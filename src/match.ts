type Change = { number: string; at: number };
type Pause = { start: number; end: number | null };
type Period = {
  starters: string[];
  start: number;
  changes: Change[];
  pauses: Pause[];
  end: number | null;
};

export type Match = {
  phase: "roster" | "lineup" | "live" | "break" | "finished";
  roster: string[];
  names: Record<string, string>;
  selected: string[];
  periods: Period[];
};

export const playerNames = [
  "Célestin",
  "Nolan",
  "Gabin",
  "Nolann",
  "Arthur",
  "Théo",
  "Enoha",
  "Lhorys",
  "Adriano",
  "Pierre",
  "Nicolas",
  "Jules",
];

export const createMatch = (): Match => ({
  phase: "roster",
  roster: [],
  names: {},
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
  if (field === "roster" && list.includes(number)) {
    const names = { ...game.names };
    delete names[number];
    return { ...game, roster: updated, names };
  }
  return { ...game, [field]: updated };
}

export function selectNumber(game: Match, number: string): Match {
  check(isNumber(number));
  return selectStoredNumber(game, number);
}

export function addPlayer(game: Match, number: string, name: string): Match {
  check(
    game.phase === "roster" &&
      !game.roster.includes(number) &&
      playerNames.includes(name) &&
      !Object.values(game.names).includes(name),
  );
  const updated = selectNumber(game, number);
  return { ...updated, names: { ...updated.names, [number]: name } };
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
  const period = {
    start: at,
    starters: game.selected,
    changes: [],
    pauses: [],
    end: null,
  };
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

export function canToggle(game: Match, number: string): boolean {
  check(game.phase === "live" && game.roster.includes(number));
  const rows = scoreboard(game, 0);
  return (
    rows.some((row) => row.number === number && row.active) ||
    rows.filter((row) => row.active).length < 5
  );
}

function recordToggle(game: Match, number: string, at: number): Match {
  check(game.roster.includes(number));
  return updateLive(game, (p) => ({
    ...p,
    changes: [...p.changes, { number, at }],
  }));
}

export function toggle(game: Match, number: string, at: number): Match {
  check(canToggle(game, number));
  return recordToggle(game, number, at);
}

export function undo(game: Match): Match {
  return updateLive(game, (p) => ({ ...p, changes: p.changes.slice(0, -1) }));
}

export function pause(game: Match, at: number): Match {
  return updateLive(game, (p) => {
    const last = p.pauses.at(-1);
    check(Number.isSafeInteger(at) && at >= (last?.end ?? p.start));
    check(!last || last.end !== null);
    return { ...p, pauses: [...p.pauses, { start: at, end: null }] };
  });
}

export function resume(game: Match, at: number): Match {
  return updateLive(game, (p) => {
    const last = p.pauses.at(-1);
    check(last !== undefined && last.end === null);
    check(Number.isSafeInteger(at) && at >= last.start);
    return {
      ...p,
      pauses: [...p.pauses.slice(0, -1), { ...last, end: at }],
    };
  });
}

export function stop(game: Match, at: number): Match {
  return updateLive(game, (p) => {
    const last = p.pauses.at(-1);
    if (last && last.end === null) {
      check(at >= last.start);
      return {
        ...p,
        end: at,
        pauses: [...p.pauses.slice(0, -1), { ...last, end: at }],
      };
    }
    return { ...p, end: at };
  });
}

export function finish(game: Match): Match {
  check(game.phase === "break" && game.periods.length >= 4);
  return { ...game, phase: "finished" };
}

function playingTime(period: Period, from: number, to: number): number {
  const duration = Math.max(0, to - from);
  const paused = period.pauses.reduce(
    (total, pause) =>
      total +
      Math.max(0, Math.min(to, pause.end ?? to) - Math.max(from, pause.start)),
    0,
  );
  return duration - paused;
}

export function elapsed(game: Match, now: number): number {
  const period = game.periods.at(-1);
  check(period !== undefined);
  return playingTime(period, period.start, period.end ?? now);
}

// Les horodatages, et non les rafraîchissements de l’écran, font foi après une mise en veille.
export function scoreboard(game: Match, now: number) {
  return game.roster.map((number) => {
    let active = false;
    let waiting = 0;
    let onCourt = 0;
    const times = game.periods.map((period) => {
      let entered = period.starters.includes(number) ? period.start : null;
      let waitingSince = entered === null ? period.start : null;
      if (entered !== null) waiting = 0;
      let played = 0;
      for (const change of period.changes) {
        if (change.number !== number) continue;
        if (entered === null) {
          entered = change.at;
          waitingSince = null;
          waiting = 0;
        } else {
          played += playingTime(period, entered, change.at);
          entered = null;
          waitingSince = change.at;
        }
      }
      active = entered !== null && period.end === null;
      onCourt =
        active && entered !== null ? playingTime(period, entered, now) : 0;
      if (entered !== null)
        played += playingTime(period, entered, period.end ?? now);
      if (waitingSince !== null)
        waiting += playingTime(period, waitingSince, period.end ?? now);
      return played;
    });
    return {
      number,
      name: game.names[number],
      times,
      active,
      total: times.reduce((a, b) => a + b, 0),
      waiting,
      onCourt,
    };
  });
}

export function benchScore(row: { total: number; waiting: number }): number {
  return row.total - 0.5 * row.waiting;
}

export function resultsRanking<T extends { number: string; total: number }>(
  rows: T[],
): T[] {
  return [...rows].sort(
    (a, b) => b.total - a.total || Number(a.number) - Number(b.number),
  );
}

export function benchRanking<
  T extends { number: string; active: boolean; total: number; waiting: number },
>(rows: T[]): T[] {
  return rows
    .filter((row) => !row.active)
    .sort(
      (a, b) =>
        benchScore(a) - benchScore(b) ||
        b.waiting - a.waiting ||
        Number(a.number) - Number(b.number),
    );
}

export const recentEntryLimit = 3 * 60 * 1000;

export function courtRanking<
  T extends { number: string; active: boolean; total: number; onCourt: number },
>(rows: T[]): T[] {
  return rows
    .filter((row) => row.active)
    .sort(
      (a, b) =>
        Number(a.onCourt < recentEntryLimit) -
          Number(b.onCourt < recentEntryLimit) ||
        b.total - a.total ||
        Number(a.number) - Number(b.number),
    );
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
      game = recordToggle(game, change.number, change.at);
    }
    if (p.pauses !== undefined) {
      check(Array.isArray(p.pauses));
      for (const entry of p.pauses) {
        check(Number.isSafeInteger(entry?.start));
        game = pause(game, entry.start);
        if (entry.end !== null) {
          check(Number.isSafeInteger(entry.end));
          game = resume(game, entry.end);
        }
      }
    }
    if (p.end !== null) {
      check(Number.isSafeInteger(p.end));
      const last = game.periods.at(-1)!.pauses.at(-1);
      check(!last || last.start <= p.end);
      check(!last || last.end === null || last.end <= p.end);
      game = stop(game, p.end);
    }
  }
  if (data.phase === "lineup")
    game = data.selected.reduce(selectStoredNumber, prepare(game));
  else check(data.selected.length === 0);
  if (data.phase === "finished") game = finish(game);
  check(game.phase === data.phase);
  if (data.names !== undefined) {
    check(
      data.names !== null &&
        typeof data.names === "object" &&
        !Array.isArray(data.names),
    );
    const names = Object.entries(data.names);
    check(
      names.every(
        ([number, name]) =>
          game.roster.includes(number) &&
          typeof name === "string" &&
          playerNames.includes(name),
      ) && new Set(names.map(([, name]) => name)).size === names.length,
    );
    game = { ...game, names: Object.fromEntries(names) };
  }
  return game;
}
