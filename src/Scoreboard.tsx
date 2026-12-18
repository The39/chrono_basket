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
  resultsRanking,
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
              {row.name && <span className="player-name">{row.name}</span>}
              <span className="time">{clock(row.total)}</span>
            </button>
          ))}
        </div>
        <aside className="ranking" aria-labelledby="ranking-title">
          <h2 id="ranking-title">Classement</h2>
          <section
            className="ranking-group"
            aria-labelledby="bench-ranking-title"
          >
            <div className="ranking-heading">
              <h3 id="bench-ranking-title">Banc</h3>
              <span>Priorité de rentrée</span>
            </div>
            {ranking.length > 1 && (
              <div
                className="bench-legend"
                role="img"
                aria-label="Vert foncé : plus prioritaire. Vert clair : moins prioritaire. Des couleurs proches indiquent des scores proches."
              >
                <span>Plus prioritaire</span>
                <span className="bench-gradient" />
                <span>Moins prioritaire</span>
              </div>
            )}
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
                    className={`bench-entry${index === 0 ? " top-priority" : ""}`}
                    style={{
                      backgroundColor: `hsl(150 50% ${lightness}%)`,
                      color: lightness < 34.3 ? "#fff" : "#000",
                    }}
                  >
                    <span className="rank" aria-label={`Priorité ${index + 1}`}>
                      {index + 1}
                    </span>
                    <span className="rank-identity">
                      <span className="rank-number">{row.number}</span>
                      {row.name && (
                        <span className="rank-name">{row.name}</span>
                      )}
                    </span>
                    <span className="rank-times">
                      <span>
                        <small>Temps de jeu total</small>
                        <strong>{clock(row.total)}</strong>
                      </span>
                      <span>
                        <small>Attente sans jeu</small>
                        <strong>{clock(row.waiting)}</strong>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
            {ranking.length === 0 && <p>Personne sur le banc</p>}
          </section>
          {onCourt.length > 0 && (
            <section
              className="ranking-group"
              aria-labelledby="court-ranking-title"
            >
              <div className="ranking-heading">
                <h3 id="court-ranking-title">Terrain</h3>
                <span>Priorité de sortie</span>
              </div>
              {onCourt.length > 1 && (
                <div
                  className="bench-legend"
                  role="img"
                  aria-label="Rouge foncé : temps de jeu total plus élevé. Rouge clair : temps de jeu total moins élevé. L’ordre tient aussi compte des entrées récentes."
                >
                  <span>Temps total élevé</span>
                  <span className="court-gradient" />
                  <span>Temps total faible</span>
                </div>
              )}
              <ul>
                {onCourt.map((row) => {
                  const lightness = courtLightness(row.total, onCourt);
                  return (
                    <li
                      key={row.number}
                      className={`court-entry ${row.onCourt < recentEntryLimit ? "recent-entry" : ""}`}
                      style={{
                        backgroundColor: `hsl(0 50% ${lightness}%)`,
                        color: lightness < 54 ? "#fff" : "#000",
                      }}
                    >
                      <span className="rank-identity">
                        <span className="rank-number">{row.number}</span>
                        {row.name && (
                          <span className="rank-name">{row.name}</span>
                        )}
                      </span>
                      <span className="rank-times">
                        <span>
                          <small>Temps de jeu total</small>
                          <strong>{clock(row.total)}</strong>
                        </span>
                        <span>
                          <small>Sur le terrain depuis</small>
                          <strong>{clock(row.onCourt)}</strong>
                        </span>
                      </span>
                      {row.onCourt < recentEntryLimit && (
                        <span className="recent-badge">Entrée récente</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>
      <div className="controls">{children}</div>
    </section>
  );
}

export function Results({ game }: { game: Match }) {
  const rows = resultsRanking(scoreboard(game, 0));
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
          {rows.map((row) => {
            const lightness = courtLightness(row.total, rows);
            return (
              <tr
                key={row.number}
                style={{
                  backgroundColor: `hsl(215 65% ${lightness}%)`,
                  color: lightness < 51 ? "#fff" : "#000",
                }}
              >
                <th scope="row">
                  {row.number}
                  {row.name && <span className="result-name">{row.name}</span>}
                </th>
                {row.times.map((t, i) => (
                  <td key={i}>{clock(t)}</td>
                ))}
                <td>{clock(row.total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
