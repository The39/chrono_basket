import { useEffect, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import {
  benchRanking,
  benchScore,
  clock,
  courtRanking,
  elapsed,
  periodName,
  recentEntryLimit,
  scoreboard,
  type Match,
} from "./match.ts";
import { benchLightness, courtLightness } from "./rankingColors.ts";

type LiveProps = {
  game: Match;
  frozenAt: number | null;
  fullNotice: number;
  onToggle: (number: string) => void;
  onPause: () => void;
  onResume: () => void;
  children: ReactNode;
};

export function Live({
  game,
  frozenAt,
  fullNotice,
  onToggle,
  onPause,
  onResume,
  children,
}: LiveProps) {
  const [time, setTime] = useState(Date.now);
  useEffect(() => {
    const tick = () => setTime(Date.now());
    const interval = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const now = frozenAt ?? time;
  const rows = scoreboard(game, now);
  const ranking = benchRanking(rows);
  const onCourt = courtRanking(rows);
  const active = rows.filter((r) => r.active).length;
  const paused = game.periods.at(-1)!.pauses.at(-1)?.end === null;
  return (
    <section className="live">
      <div className="row">
        <div>
          <div className="eyebrow">{paused ? "En pause" : "En jeu"}</div>
          <h1>{periodName(game.periods.length)}</h1>
        </div>
        <div className="timer-controls">
          <div className="elapsed">{clock(elapsed(game, now))}</div>
          <button
            className="pause-button"
            onClick={paused ? onResume : onPause}
          >
            {paused ? <Play /> : <Pause />}
            {paused ? "Redémarrer" : "Pause"}
          </button>
        </div>
      </div>
      <div className="row stats">
        <span>Temps total joué</span>
        <span className={active === 5 ? "badge" : "badge warn"} role="status">
          {active} / 5 sur le terrain
        </span>
      </div>
      <div className={`live-content ${rows.length <= 10 ? "up-to-ten" : ""}`}>
        <div className={`grid players ${rows.length > 12 ? "compact" : ""}`}>
          {fullNotice > 0 && (
            <div key={fullNotice} className="full-notice" role="alert">
              <strong>5 joueurs déjà sur le terrain</strong>
              <p>Fais sortir un joueur avant d’en faire entrer un autre.</p>
            </div>
          )}
          {rows.map((row) => (
            <button
              key={row.number}
              aria-pressed={row.active}
              onClick={() => onToggle(row.number)}
            >
              <span className="status">{row.active ? "Terrain" : "Banc"}</span>
              <b>{row.number}</b>
              <span className="time">{clock(row.total)}</span>
            </button>
          ))}
        </div>
        <aside className="ranking" aria-labelledby="ranking-title">
          <h2 id="ranking-title">Classement</h2>
          <p>BANC : Priorité de rentrée</p>
          <ol>
            {ranking.map((row, index) => {
              const lightness = benchLightness(
                benchScore(row),
                benchScore(ranking[0]!),
                benchScore(ranking[ranking.length - 1]!),
              );
              return (
                <li
                  key={row.number}
                  className="bench-entry"
                  style={{
                    backgroundColor: `hsl(145 60% ${lightness}%)`,
                    color: lightness < 33 ? "#fff" : "#000",
                  }}
                >
                  <span className="rank">{index + 1}</span>
                  <span className="rank-number">{row.number}</span>
                  <span className="rank-times">
                    <span>Jeu {clock(row.total)}</span>
                    <span>Attente {clock(row.waiting)}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          {ranking.length === 0 && <p>Personne sur le banc</p>}
          {onCourt.length > 0 && (
            <>
              <p className="ranking-section">TERRAIN : priorité de sortie</p>
              <ul>
                {onCourt.map((row) => {
                  const lightness = courtLightness(row.total, onCourt);
                  return (
                    <li
                      key={row.number}
                      className={`court-entry ${row.onCourt < recentEntryLimit ? "recent-entry" : ""}`}
                      style={{
                        backgroundColor: `hsl(210 60% ${lightness}%)`,
                        color: lightness < 47 ? "#fff" : "#000",
                      }}
                    >
                      <span className="rank-number">{row.number}</span>
                      <span className="rank-times">
                        <span>Jeu {clock(row.total)}</span>
                        <span>
                          Sur le terrain{" "}
                          <span className="court-duration">
                            {clock(row.onCourt)}
                          </span>
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </aside>
      </div>
      <div className="controls">{children}</div>
    </section>
  );
}

export function Results({ game }: { game: Match }) {
  return (
    <div className="scroll">
      <table aria-label="Temps de jeu par période et total">
        <thead>
          <tr>
            <th scope="col">N°</th>
            {game.periods.map((_, i) => (
              <th scope="col" key={i} aria-label={periodName(i + 1)}>
                {i < 4 ? `Q${i + 1}` : `P${i - 3}`}
              </th>
            ))}
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {scoreboard(game, 0).map((row) => (
            <tr key={row.number}>
              <th scope="row">{row.number}</th>
              {row.times.map((t, i) => (
                <td key={i}>{clock(t)}</td>
              ))}
              <td>{clock(row.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
