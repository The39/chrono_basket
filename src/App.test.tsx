// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  createMatch,
  prepare,
  selectNumber,
  start,
  toggle,
  type Match,
} from "./match.ts";

const startSound = vi.fn();
const resumeSound = vi.fn();
const numbers = ["4", "5", "6", "7", "8"];

function liveGame() {
  const roster = numbers.reduce(selectNumber, createMatch());
  return start(numbers.reduce(selectNumber, prepare(roster)), Date.now());
}

async function renderGame(game: Match) {
  localStorage.setItem("basket-chrono:v1", JSON.stringify(game));
  const { default: App } = await import("./App.tsx");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(<App />));
  return { container, root };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "AudioContext",
    class {
      state = "suspended";
      currentTime = 0;
      destination = {};
      createOscillator() {
        return {
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
          start: startSound,
          stop: vi.fn(),
        };
      }
      createGain() {
        return {
          gain: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn(),
        };
      }
      close() {
        return Promise.resolve();
      }
      resume() {
        resumeSound();
        this.state = "running";
        return Promise.resolve();
      }
    },
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  localStorage.clear();
  document.body.innerHTML = "";
});

test("En jeu, le rappel apparaît après quatre secondes et le bip se répète", async () => {
  const { container, root } = await renderGame(liveGame());
  const player = container.querySelector<HTMLButtonElement>(".players button");
  expect(player).not.toBeNull();
  await act(async () => player!.click());
  expect(resumeSound).toHaveBeenCalledTimes(1);
  await act(async () => vi.advanceTimersByTime(3999));
  expect(startSound).not.toHaveBeenCalled();
  expect(container.querySelector(".missing-notice")).toBeNull();
  await act(async () => vi.advanceTimersByTime(1));
  expect(startSound).toHaveBeenCalledTimes(1);
  expect(container.querySelector(".missing-notice")?.textContent).toContain(
    "Il manque 1 joueur sur le terrain.",
  );
  await act(async () => vi.advanceTimersByTime(2999));
  expect(startSound).toHaveBeenCalledTimes(1);
  await act(async () => vi.advanceTimersByTime(1));
  expect(startSound).toHaveBeenCalledTimes(2);
  await act(async () => player!.click());
  expect(container.querySelector(".missing-notice")).toBeNull();
  await act(async () => vi.advanceTimersByTime(6000));
  expect(startSound).toHaveBeenCalledTimes(2);
  await act(async () => root.unmount());
});

test("Le nombre manquant change sans repousser les rappels tant que le cinq est incomplet", async () => {
  const { container, root } = await renderGame(liveGame());
  const players =
    container.querySelectorAll<HTMLButtonElement>(".players button");
  await act(async () => players[0]!.click());
  await act(async () => vi.advanceTimersByTime(3000));
  await act(async () => players[1]!.click());
  await act(async () => vi.advanceTimersByTime(1000));
  expect(startSound).toHaveBeenCalledTimes(1);
  expect(container.querySelector(".missing-notice")?.textContent).toContain(
    "Il manque 2 joueurs sur le terrain.",
  );
  await act(async () => players[0]!.click());
  expect(container.querySelector(".missing-notice")?.textContent).toContain(
    "Il manque 1 joueur sur le terrain.",
  );
  await act(async () => vi.advanceTimersByTime(3000));
  expect(startSound).toHaveBeenCalledTimes(2);
  await act(async () => players[1]!.click());
  await act(async () => players[0]!.click());
  expect(container.querySelector(".missing-notice")).toBeNull();
  await act(async () => vi.advanceTimersByTime(3999));
  expect(startSound).toHaveBeenCalledTimes(2);
  await act(async () => vi.advanceTimersByTime(1));
  expect(startSound).toHaveBeenCalledTimes(3);
  await act(async () => root.unmount());
});

test("Aucun bip pendant la sélection de l’effectif ni du cinq de départ", async () => {
  const roster = numbers.slice(0, 4).reduce(selectNumber, createMatch());
  const { root } = await renderGame(roster);
  await act(async () => vi.advanceTimersByTime(6000));
  expect(startSound).not.toHaveBeenCalled();
  await act(async () => root.unmount());

  const fullRoster = numbers.reduce(selectNumber, createMatch());
  const lineup = numbers.slice(0, 4).reduce(selectNumber, prepare(fullRoster));
  const next = await renderGame(lineup);
  await act(async () => vi.advanceTimersByTime(6000));
  expect(startSound).not.toHaveBeenCalled();
  await act(async () => next.root.unmount());
});

test("Une entrée avant quatre secondes annule le bip", async () => {
  const { container, root } = await renderGame(liveGame());
  const player = container.querySelector<HTMLButtonElement>(".players button")!;
  await act(async () => player.click());
  await act(async () => vi.advanceTimersByTime(3999));
  await act(async () => player.click());
  await act(async () => vi.advanceTimersByTime(2000));
  expect(startSound).not.toHaveBeenCalled();
  await act(async () => root.unmount());
});

test("La pause suspend le rappel et le délai repart à la reprise", async () => {
  const { container, root } = await renderGame(liveGame());
  const player = container.querySelector<HTMLButtonElement>(".players button")!;
  await act(async () => player.click());
  await act(async () => vi.advanceTimersByTime(3999));
  const pause = Array.from(container.querySelectorAll("button")).find(
    (button) => button.textContent?.includes("Pause"),
  );
  expect(pause).toBeDefined();
  await act(async () => pause!.click());
  await act(async () => vi.advanceTimersByTime(6000));
  expect(startSound).not.toHaveBeenCalled();
  const resume = Array.from(container.querySelectorAll("button")).find(
    (button) => button.textContent?.includes("Redémarrer"),
  );
  expect(resume).toBeDefined();
  await act(async () => resume!.click());
  await act(async () => vi.advanceTimersByTime(3999));
  expect(startSound).not.toHaveBeenCalled();
  await act(async () => vi.advanceTimersByTime(1));
  expect(startSound).toHaveBeenCalledTimes(1);
  await act(async () => root.unmount());
});

test("Après restauration, le son peut être activé si le navigateur le bloque", async () => {
  const four = toggle(liveGame(), "4", Date.now());
  const { container, root } = await renderGame(four);
  await act(async () => vi.advanceTimersByTime(4000));
  expect(startSound).not.toHaveBeenCalled();
  expect(container.querySelector(".missing-notice")).not.toBeNull();
  const enable = Array.from(container.querySelectorAll("button")).find(
    (button) => button.textContent?.includes("Activer le son"),
  );
  expect(enable).toBeDefined();
  await act(async () => enable!.click());
  await act(async () => vi.advanceTimersByTime(3000));
  expect(startSound).toHaveBeenCalledTimes(1);
  await act(async () => root.unmount());
});
