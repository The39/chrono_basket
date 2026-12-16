type Change = { number: string; at: number };
type Period = {
  starters: string[];
  start: number;
  changes: Change[];
  end: number | null;
};

export type Match = {
  phase: "roster" | "lineup" | "live" | "break" | "finished";
  roster: string[];
  selected: string[];
  periods: Period[];
};

export const createMatch = (): Match => ({
  phase: "roster",
  roster: [],
  selected: [],
  periods: [],
});

function isStoredNumber(value: unknown): value is string {
  return typeof value === "string" && /^(00|0|[1-9]\d?)$/.test(value);
}

function check(condition: boolean): asserts condition {
  if (!condition) throw new Error("État de match incohérent.");
}

export function isNumber(value: unknown): value is string {
  return typeof value === "string" && /^(?:[4-9]|[1-9]\d)$/.test(value);
}

function selectStoredNumber(game: Match, number: string): Match {
  check(isStoredNumber(number));
  const field = game.phase === "roster" ? "roster" : "selected";
  const list = game[field];
  if (field === "selected") {
    check(game.phase === "lineup" && game.roster.includes(number));
    check(list.length < 5 || list.includes(number));
  }
  const updated = list.includes(number)
    ? list.filter((n) => n !== number)
    : [...list, number];
  return { ...game, [field]: updated };
}

export function selectNumber(game: Match, number: string): Match {
  check(isNumber(number));
  return selectStoredNumber(game, number);
}

export function prepare(game: Match): Match {
  check(
    (game.phase === "roster" || game.phase === "break") &&
      game.roster.length >= 5,
  );
  return {
    ...game,
    phase: "lineup",
    roster: [...game.roster].sort((a, b) => Number(a) - Number(b)),
    selected: [],
  };
}

export function back(game: Match): Match {
  check(game.phase === "lineup");
  return {
    ...game,
    phase: game.periods.length ? "break" : "roster",
    selected: [],
  };
}

export function start(game: Match, at: number): Match {
  check(game.phase === "lineup" && game.selected.length === 5);
  const period = { start: at, starters: game.selected, changes: [], end: null };
  return {
    ...game,
    phase: "live",
    selected: [],
    periods: [...game.periods, period],
  };
}

function updateLive(game: Match, update: (period: Period) => Period): Match {
  const current = game.periods.at(-1);
  check(game.phase === "live" && current !== undefined);
  const next = update(current);
  return {
    ...game,
    phase: next.end === null ? "live" : "break",
    periods: [...game.periods.slice(0, -1), next],
  };
}

export function toggle(game: Match, number: string, at: number): Match {
  check(game.roster.includes(number));
  return updateLive(game, (p) => ({
    ...p,
    changes: [...p.changes, { number, at }],
  }));
}

export function undo(game: Match): Match {
  return updateLive(game, (p) => ({ ...p, changes: p.changes.slice(0, -1) }));
}

export function stop(game: Match, at: number): Match {
  return updateLive(game, (p) => ({ ...p, end: at }));
}

export function finish(game: Match): Match {
  check(game.phase === "break" && game.periods.length >= 4);
  return { ...game, phase: "finished" };
}

// Les horodatages, et non les rafraîchissements de l’écran, font foi après une mise en veille.
export function scoreboard(game: Match, now: number) {
  return game.roster.map((number) => {
    let active = false;
    const times = game.periods.map((period) => {
      let entered = period.starters.includes(number) ? period.start : null;
      let played = 0;
      for (const change of period.changes) {
        if (change.number !== number) continue;
        if (entered === null) entered = change.at;
        else {
          played += Math.max(0, change.at - entered);
          entered = null;
        }
      }
      active = entered !== null && period.end === null;
      if (entered !== null)
        played += Math.max(0, (period.end ?? now) - entered);
      return played;
    });
    return { number, times, active, total: times.reduce((a, b) => a + b, 0) };
  });
}

export function clock(ms: number) {
  const seconds = Math.floor(Math.max(ms, 0) / 1000);
  return [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export function periodName(n: number) {
  return n <= 4 ? `Quart-temps ${n}` : `Prolongation ${n - 4}`;
}

function numbers(list: unknown): list is string[] {
  return (
    Array.isArray(list) &&
    list.every(isStoredNumber) &&
    new Set(list).size === list.length
  );
}

export function restore(raw: string): Match {
  const data = JSON.parse(raw);
  check(
    numbers(data?.roster) &&
      numbers(data.selected) &&
      Array.isArray(data.periods),
  );
  let game = data.roster.reduce(selectStoredNumber, createMatch());
  for (const p of data.periods) {
    check(
      numbers(p?.starters) &&
        Number.isSafeInteger(p.start) &&
        Array.isArray(p.changes),
    );
    game = start(p.starters.reduce(selectStoredNumber, prepare(game)), p.start);
    for (const change of p.changes) {
      check(Number.isSafeInteger(change?.at));
      game = toggle(game, change.number, change.at);
    }
    if (p.end !== null) {
      check(Number.isSafeInteger(p.end));
      game = stop(game, p.end);
    }
  }
  if (data.phase === "lineup")
    game = data.selected.reduce(selectStoredNumber, prepare(game));
  else check(data.selected.length === 0);
  if (data.phase === "finished") game = finish(game);
  check(game.phase === data.phase);
  return game;
}
