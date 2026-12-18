import { test } from "node:test";
import assert from "node:assert/strict";
import { benchLightness, courtLightness } from "./rankingColors.ts";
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
  benchRanking,
  courtRanking,
  resultsRanking,
  restore,
  clock,
  periodName,
  isNumber,
  pause,
  resume,
  elapsed,
  addPlayer,
  playerNames,
} from "./match.ts";

const five = ["4", "5", "7", "8", "9"];
const roster = [...five, "12"].reduce(selectNumber, createMatch());
const ready = five.reduce(selectNumber, prepare(roster));
const live = start(ready, 1000);

test("Un prénom ne peut être attribué qu’une fois et redevient disponible après retrait", () => {
  let game = addPlayer(createMatch(), "4", "Célestin");
  assert.throws(() => addPlayer(game, "5", "Célestin"));
  assert.throws(() => addPlayer(game, "4", "Nolan"));
  assert.throws(() => addPlayer(game, "5", "Inconnu"));
  game = selectNumber(game, "4");
  assert.deepEqual(game.names, {});
  game = addPlayer(game, "5", "Célestin");
  assert.equal(game.names["5"], "Célestin");
  assert.equal(playerNames.length, 12);
});

test("Les prénoms persistent pendant le match et les anciennes sauvegardes restent lisibles", () => {
  const named = addPlayer(roster, "13", "Nolann");
  const running = start(five.reduce(selectNumber, prepare(named)), 1000);
  assert.equal(restore(JSON.stringify(running)).names["13"], "Nolann");
  const old = JSON.parse(JSON.stringify(live));
  delete old.names;
  assert.deepEqual(restore(JSON.stringify(old)).names, {});
  assert.throws(() =>
    restore(
      JSON.stringify({ ...named, names: { "13": "Nolann", "4": "Nolann" } }),
    ),
  );
  assert.throws(() =>
    restore(JSON.stringify({ ...named, names: { "99": "Nolan" } })),
  );
  assert.throws(() =>
    restore(JSON.stringify({ ...named, names: { "13": "Inconnu" } })),
  );
});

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
  const four = toggle(live, "7", 2000);
  const replaced = toggle(four, "12", 3000);
  assert.equal(
    scoreboard(undo(replaced), 7000).find((p) => p.number === "12")?.total,
    0,
  );
  const back = undo(restore(JSON.stringify(four)));
  assert.equal(
    scoreboard(back, 8000).find((p) => p.number === "7")?.total,
    7000,
  );
});

test("Une entrée est bloquée à cinq, mais une sortie libère une place", () => {
  assert.throws(() => toggle(live, "12", 2000));
  assert.throws(() => toggle(pause(live, 1500), "12", 2000));
  const four = toggle(live, "7", 2000);
  const replaced = toggle(four, "12", 3000);
  assert.equal(scoreboard(replaced, 4000).filter((p) => p.active).length, 5);
  assert.equal(
    scoreboard(replaced, 4000).find((p) => p.number === "12")?.active,
    true,
  );
});

test("Les anciens matchs à plus de cinq restent lisibles et permettent les sorties", () => {
  const saved = {
    ...live,
    periods: [{ ...live.periods[0], changes: [{ number: "12", at: 2000 }] }],
  };
  const six = restore(JSON.stringify(saved));
  assert.equal(scoreboard(six, 3000).filter((p) => p.active).length, 6);
  const fiveAgain = toggle(six, "7", 4000);
  assert.throws(() => toggle(fiveAgain, "7", 5000));
  assert.equal(scoreboard(fiveAgain, 5000).filter((p) => p.active).length, 5);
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

test("La pause fige les compteurs et la reprise exclut toute sa durée", () => {
  const paused = pause(live, 11000);
  assert.equal(elapsed(paused, 51000), 10000);
  assert.equal(scoreboard(paused, 51000)[0]?.total, 10000);
  const resumed = resume(restore(JSON.stringify(paused)), 61000);
  assert.equal(elapsed(resumed, 71000), 20000);
  assert.equal(scoreboard(resumed, 71000)[0]?.total, 20000);
  assert.equal(
    scoreboard(restore(JSON.stringify(resumed)), 71000)[0]?.total,
    20000,
  );
});

test("Les changements et leur annulation restent possibles pendant une pause", () => {
  let game = pause(live, 11000);
  game = toggle(game, "7", 21000);
  game = toggle(game, "12", 31000);
  game = restore(JSON.stringify(undo(game)));
  game = toggle(game, "12", 41000);
  game = resume(game, 51000);
  const rows = scoreboard(game, 61000);
  assert.equal(rows.find((p) => p.number === "7")?.total, 10000);
  assert.equal(rows.find((p) => p.number === "12")?.total, 10000);
  assert.equal(rows.find((p) => p.number === "7")?.active, false);
  assert.equal(rows.find((p) => p.number === "12")?.active, true);
});

test("L’attente commence à la sortie et se remet à zéro à l’entrée", () => {
  const four = toggle(live, "7", 11000);
  const replaced = toggle(four, "12", 21000);
  const rows = scoreboard(replaced, 31000);
  assert.equal(rows.find((p) => p.number === "7")?.waiting, 20000);
  assert.equal(rows.find((p) => p.number === "12")?.waiting, 0);
  assert.equal(
    scoreboard(undo(replaced), 31000).find((p) => p.number === "12")?.waiting,
    30000,
  );
});

test("L’attente traverse les périodes sans compter les pauses ni les intermissions", () => {
  let game = pause(live, 11000);
  game = resume(game, 31000);
  game = stop(game, 41000);
  game = start(five.reduce(selectNumber, prepare(game)), 101000);
  game = pause(game, 111000);
  assert.equal(
    scoreboard(restore(JSON.stringify(game)), 151000).find(
      (p) => p.number === "12",
    )?.waiting,
    30000,
  );
  game = toggle(game, "7", 121000);
  game = toggle(game, "12", 131000);
  game = resume(game, 141000);
  const rows = scoreboard(game, 151000);
  assert.equal(rows.find((p) => p.number === "7")?.waiting, 10000);
  assert.equal(rows.find((p) => p.number === "12")?.waiting, 0);
});

test("Le classement du banc privilégie le score puis l’attente", () => {
  const ranking = benchRanking([
    { number: "4", active: false, total: 480000, waiting: 360000 },
    { number: "5", active: false, total: 360000, waiting: 60000 },
    { number: "7", active: false, total: 420000, waiting: 240000 },
    { number: "8", active: true, total: 0, waiting: 0 },
  ]);
  assert.deepEqual(
    ranking.map((p) => p.number),
    ["4", "7", "5"],
  );
});

test("La couleur du banc reflète proportionnellement les écarts de score", () => {
  const first = benchLightness(-100, -100, 300);
  const near = benchLightness(-90, -100, 300);
  const middle = benchLightness(100, -100, 300);
  const last = benchLightness(300, -100, 300);
  assert.ok(first < near && near < middle && middle < last);
  assert.equal(near - first, (last - first) / 40);
  assert.equal(middle - first, (last - first) / 2);
  assert.equal(benchLightness(-100, -100, 300), first);
  assert.equal(benchLightness(50, 50, 50), first);
});

test("La couleur du terrain suit les écarts de temps total, indépendamment du classement", () => {
  const rows = [{ total: 300 }, { total: 100 }, { total: 400 }, { total: 300 }];
  const colors = rows.map((row) => courtLightness(row.total, rows));
  assert.ok(colors[2]! < colors[0]! && colors[0]! < colors[1]!);
  assert.equal(colors[0], colors[3]);
  assert.equal(colors[0]! - colors[2]!, (colors[1]! - colors[2]!) / 3);
  assert.equal(courtLightness(100, [{ total: 100 }]), colors[2]);
});

test("Le bilan classe les temps totaux décroissants, puis les numéros croissants", () => {
  const rows = [
    { number: "12", total: 300 },
    { number: "4", total: 100 },
    { number: "9", total: 300 },
    { number: "5", total: 0 },
  ];
  assert.deepEqual(
    resultsRanking(rows).map((row) => row.number),
    ["9", "12", "4", "5"],
  );
  assert.deepEqual(
    rows.map((row) => row.number),
    ["12", "4", "9", "5"],
  );
  assert.deepEqual(resultsRanking([]), []);
});

test("Le temps sur le terrain repart à l’entrée et exclut les pauses", () => {
  let game = toggle(live, "7", 11000);
  game = toggle(game, "12", 21000);
  game = pause(game, 31000);
  game = toggle(game, "12", 41000);
  game = toggle(game, "7", 51000);
  game = resume(game, 61000);
  let rows = scoreboard(restore(JSON.stringify(game)), 71000);
  assert.equal(rows.find((p) => p.number === "4")?.onCourt, 40000);
  assert.equal(rows.find((p) => p.number === "7")?.onCourt, 10000);
  assert.equal(rows.find((p) => p.number === "12")?.onCourt, 0);
  game = undo(undo(game));
  rows = scoreboard(game, 71000);
  assert.equal(rows.find((p) => p.number === "12")?.onCourt, 20000);
});

test("La durée sur le terrain repart au début de chaque période", () => {
  const game = start(
    five.reduce(selectNumber, prepare(stop(live, 61000))),
    101000,
  );
  const row = scoreboard(game, 111000).find((p) => p.number === "4")!;
  assert.equal(row.total, 70000);
  assert.equal(row.onCourt, 10000);
});

test("Le classement du terrain place les entrées de moins de trois minutes en dernier", () => {
  const ranking = courtRanking([
    { number: "4", active: true, total: 900000, onCourt: 179999 },
    { number: "5", active: true, total: 300000, onCourt: 180000 },
    { number: "7", active: true, total: 600000, onCourt: 300000 },
    { number: "8", active: true, total: 1000000, onCourt: 60000 },
    { number: "9", active: false, total: 2000000, onCourt: 0 },
    { number: "12", active: true, total: 600000, onCourt: 180000 },
  ]);
  assert.deepEqual(
    ranking.map((p) => p.number),
    ["7", "12", "5", "8", "4"],
  );
});

test("Finir pendant une pause et les pauses successives conservent les temps", () => {
  let game = resume(pause(live, 11000), 21000);
  game = pause(game, 31000);
  assert.throws(() => pause(game, 32000));
  assert.throws(() => resume(game, 30000));
  game = stop(game, 51000);
  assert.equal(
    scoreboard(restore(JSON.stringify(game)), 90000)[0]?.total,
    20000,
  );
  assert.throws(() => resume(game, 52000));
});

test("Une sauvegarde contenant des pauses incohérentes est rejetée", () => {
  const invalid = {
    ...live,
    periods: [{ ...live.periods[0], pauses: [{ start: 2000, end: 1000 }] }],
  };
  assert.throws(() => restore(JSON.stringify(invalid)));
});

test("Une sauvegarde incohérente est signalée avant toute reprise", () => {
  assert.throws(() => restore('{"phase":"live"}'));
  assert.throws(() => restore(JSON.stringify({ ...live, roster: ["7"] })));
});
