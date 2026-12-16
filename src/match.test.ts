import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createMatch,
  selectNumber,
  prepare,
  start,
  toggle,
  undo,
  stop,
  finish,
  scoreboard,
  restore,
  clock,
  periodName,
  isNumber,
} from "./match.ts";

const five = ["4", "5", "7", "8", "9"];
const roster = [...five, "12"].reduce(selectNumber, createMatch());
const ready = five.reduce(selectNumber, prepare(roster));
const live = start(ready, 1000);

test("Les nouveaux numéros de maillot vont de 4 à 99", () => {
  for (const number of ["00", "0", "1", "2", "3", "100"]) {
    assert.equal(isNumber(number), false);
    assert.throws(() => selectNumber(createMatch(), number));
  }
  assert.equal(isNumber("4"), true);
  assert.equal(isNumber("99"), true);
});

test("Les anciens numéros restent lisibles dans un match sauvegardé", () => {
  const saved = JSON.stringify({
    phase: "roster",
    roster: ["00", "0", "1", "2", "3"],
    selected: [],
    periods: [],
  });
  assert.deepEqual(restore(saved).roster, ["00", "0", "1", "2", "3"]);
});

test("Le cinq doit comporter exactement cinq numéros distincts de l’effectif", () => {
  assert.throws(() => prepare(createMatch()));
  assert.throws(() => start(selectNumber(ready, "7"), 1000));
  assert.throws(() => selectNumber(ready, "12"));
  assert.throws(() => selectNumber(prepare(roster), "23"));
  assert.equal(scoreboard(live, 2000).length, 6);
});

test("Sortie et entrée indépendantes, y compris après fermeture du navigateur", () => {
  const four = toggle(live, "7", 62000);
  assert.equal(scoreboard(four, 63000).filter((p) => p.active).length, 4);
  const saved = JSON.stringify(toggle(four, "12", 64000));
  const rows = scoreboard(restore(saved), 701000);
  assert.equal(rows.find((p) => p.number === "7")?.total, 61000);
  assert.equal(rows.find((p) => p.number === "12")?.total, 637000);
  assert.equal(clock(rows[0]!.total), "11:40");
});

test("Annuler efface l’entrée ou la sortie, sans trou dans les temps", () => {
  const six = toggle(live, "12", 2000);
  assert.equal(
    scoreboard(undo(six), 7000).find((p) => p.number === "12")?.total,
    0,
  );
  const back = undo(restore(JSON.stringify(toggle(six, "7", 3000))));
  assert.equal(
    scoreboard(back, 8000).find((p) => p.number === "7")?.total,
    7000,
  );
  assert.equal(
    scoreboard(back, 8000).find((p) => p.number === "12")?.total,
    6000,
  );
});

test("Les pauses sont exclues et les prolongations ont leurs propres colonnes", () => {
  let game = stop(live, 61000);
  assert.throws(() => finish(game));
  assert.equal(scoreboard(game, 100000)[0]?.total, 60000);
  for (let n = 2; n <= 6; n++) {
    const t = n * 100000;
    game = stop(
      start(five.reduce(selectNumber, prepare(game)), t),
      t + n * 1000,
    );
  }
  const ended = restore(JSON.stringify(finish(game)));
  const row = scoreboard(ended, 999999)[0]!;
  assert.deepEqual(row.times, [60000, 2000, 3000, 4000, 5000, 6000]);
  assert.equal(row.total, 80000);
  assert.equal(periodName(6), "Prolongation 2");
  assert.throws(() => prepare(ended));
});

test("Une sauvegarde incohérente est signalée avant toute reprise", () => {
  assert.throws(() => restore('{"phase":"live"}'));
  assert.throws(() => restore(JSON.stringify({ ...live, roster: ["7"] })));
});
