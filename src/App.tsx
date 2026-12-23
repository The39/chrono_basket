import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Clock3,
  Flag,
  ListOrdered,
  Play,
  Plus,
  RotateCcw,
  Shirt,
  Square,
  Timer,
  TriangleAlert,
  Undo2,
  UsersRound,
  X,
} from "lucide-react";
import {
  back,
  addPlayer,
  canToggle,
  clock,
  createMatch,
  finish,
  isNumber,
  elapsed,
  pause,
  periodName,
  playerNames,
  prepare,
  restore,
  resume,
  scoreboard,
  selectNumber,
  start,
  stop,
  toggle,
  undo,
  type Match,
} from "./match.ts";
import { scheduleSelectionReminder } from "./selectionReminder.ts";
import { Live, Results } from "./Scoreboard.tsx";
import ball from "./ball.webp";

const key = "basket-chrono:v1";
const common = Array.from({ length: 16 }, (_, i) => String(i + 4));
type Modal =
  | "help"
  | "number"
  | "reset"
  | "finish"
  | { stopAt: number }
  | { number: string };

function load() {
  try {
    const raw = localStorage.getItem(key);
    return { game: raw === null ? createMatch() : restore(raw), warning: "" };
  } catch (error) {
    console.error("Lecture du match impossible", error);
    return {
      game: createMatch(),
      warning:
        "Impossible de lire le match sauvegardé. Une nouvelle sélection tentera de le remplacer.",
    };
  }
}

function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="dialog-title">
      <div className="row">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon" onClick={close} aria-label="Fermer">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

function Header({
  onHelp,
  onReset,
}: {
  onHelp: () => void;
  onReset: () => void;
}) {
  return (
    <header>
      <div className="wrap row">
        <div className="brand">
          <svg viewBox="0 0 54 40" width="48" aria-hidden="true">
            <path
              d="M2 11h22M8 20h12M1 29h22"
              stroke="currentColor"
              strokeWidth="3.5"
            />
            <g transform="rotate(-32 32 20)">
              <circle
                cx="32"
                cy="20"
                r="19"
                fill="currentColor"
                stroke="var(--background)"
                strokeWidth="2"
              />
              <path
                d="M32 1v38M13 20h38M19 6Q32 20 19 34M45 6Q32 20 45 34"
                fill="none"
                stroke="var(--background)"
                strokeWidth="2.4"
              />
            </g>
          </svg>
          <span>
            Basket <em>Chrono</em>
          </span>
        </div>
        <div className="actions">
          <button className="help" onClick={onHelp}>
            <CircleHelp size={18} />
            Aide
          </button>
          <button
            className="reset-button"
            aria-label="New match"
            onClick={onReset}
          >
            <RotateCcw size={17} />
            <span className="reset-label">New match</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function Hero({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="hero">
      <div className="art" aria-hidden="true">
        <svg viewBox="0 0 640 300" fill="none">
          <g
            transform="translate(346 154) rotate(-26)"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M-342 -190H243V190H-342ZM-250 -190V190M243 -64H95V64H243M243 -158H183a158 158 0 0 0 0 316H243" />
            <circle cx="95" r="47" />
            <circle cx="-250" r="49" />
            <path d="M210 -26V26M194 0h16M-375 170h310M-410 180h300M-355 -144h230" />
          </g>
        </svg>
        <img src={ball} alt="" />
      </div>
      <div className="eyebrow">{label}</div>
      <h1>{title}</h1>
      <div className="meta">{children}</div>
    </section>
  );
}

function NumberForm({ game, add }: { game: Match; add: (n: string) => void }) {
  const [value, setValue] = useState("");
  const duplicate = game.roster.includes(value);
  const valid = isNumber(value) && !duplicate;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) add(value);
      }}
    >
      <label htmlFor="jersey">Numéro de maillot (4 à 99)</label>
      <input
        autoFocus
        id="jersey"
        inputMode="numeric"
        autoComplete="off"
        maxLength={2}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {value && !valid && (
        <p role="alert">
          {duplicate
            ? "Ce joueur est déjà dans l’effectif."
            : "Numéro invalide."}
        </p>
      )}
      <button className="primary" disabled={!valid}>
        <Plus />
        Ajouter le joueur
      </button>
    </form>
  );
}

function Selection({
  game,
  apply,
  add,
  chooseName,
}: {
  game: Match;
  apply: (game: Match) => void;
  add: () => void;
  chooseName: (number: string) => void;
}) {
  const setup = game.phase === "roster";
  const period = game.periods.length + 1;
  const overtime = period > 4;
  const chosen = setup ? game.roster : game.selected;
  const count = chosen.length;
  const numbers = setup
    ? [...common, ...chosen.filter((n) => !common.includes(n))]
    : game.roster;
  return (
    <>
      <Hero
        label={setup ? "Avant-match" : periodName(period)}
        title={setup ? "Nouveau match" : "Cinq de départ"}
      >
        <span>
          <Clock3 />
          {setup ? "4 × 10 min" : overtime ? "5 min" : "10 min"}
        </span>
        <span>
          <UsersRound />5 joueurs
        </span>
        {setup && (
          <span>
            <Timer />
            Prol. 5 min
          </span>
        )}
      </Hero>
      <section className="panel">
        <div className="row">
          <h2>
            <Shirt />
            {setup ? "Effectif du match" : "Sur le terrain"}
          </h2>
          <span className="badge" aria-live="polite">
            {setup ? `${count} joueur${count > 1 ? "s" : ""}` : `${count} / 5`}
          </span>
        </div>
        <p>
          {setup
            ? "Sélectionne les numéros des joueurs présents et associe un prénom à chacun."
            : "Choisis les cinq joueurs qui commencent cette période."}
        </p>
        <div className={`grid ${setup ? "roster" : "lineup"}`}>
          {numbers.map((n) => {
            const selected = chosen.includes(n);
            return (
              <button
                key={n}
                aria-pressed={selected}
                disabled={!setup && count === 5 && !selected}
                onClick={() =>
                  setup && !selected
                    ? chooseName(n)
                    : apply(selectNumber(game, n))
                }
              >
                <span>{n}</span>
                {game.names[n] && (
                  <span className="player-name">{game.names[n]}</span>
                )}
                {selected && <Check size={15} strokeWidth={3} />}
              </button>
            );
          })}
        </div>
        {setup && (
          <button className="other" onClick={add}>
            <Plus size={19} />
            Autre numéro
          </button>
        )}
        <div className="footer">
          {setup ? (
            <div className="progress">
              <div aria-hidden="true">
                {[1, 2, 3, 4, 5].map((i) => (
                  <i key={i} className={count >= i ? "full" : ""} />
                ))}
              </div>
              {count >= 5 ? "Effectif prêt" : "5 joueurs minimum"}
            </div>
          ) : (
            <button className="secondary" onClick={() => apply(back(game))}>
              <ArrowLeft />
              Retour
            </button>
          )}
          <button
            className="primary"
            disabled={count < 5}
            onClick={() =>
              apply(setup ? prepare(game) : start(game, Date.now()))
            }
          >
            {setup ? (
              <>
                Choisir le cinq de départ
                <ArrowRight />
              </>
            ) : (
              <>
                <Play fill="currentColor" />
                {overtime ? "Début de la prolongation" : "Début du quart"}
              </>
            )}
          </button>
        </div>
      </section>
    </>
  );
}

export default function App() {
  const [{ game, warning }, setState] = useState(load);
  const [modal, show] = useState<Modal | null>(null);
  const [page, setPage] = useState<"match" | "players">("match");
  const [fullNotice, setFullNotice] = useState(0);
  const [audioWarning, setAudioWarning] = useState("");
  const [missingNotice, setMissingNotice] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const close = () => show(null);
  const count = game.periods.length;
  const finished = game.phase === "finished";
  const live = game.phase === "live";
  const endLabel = count > 4 ? "Fin de la prolongation" : "Fin du quart";
  const activeCount = live
    ? scoreboard(game, Date.now()).filter((row) => row.active).length
    : 0;
  const paused = live && game.periods.at(-1)?.pauses.at(-1)?.end === null;
  const stopping = !!modal && typeof modal === "object" && "stopAt" in modal;
  const remindMissing = live && !paused && !stopping && activeCount < 5;

  function audioError(error: unknown) {
    console.error("Rappel sonore indisponible", error);
    setAudioWarning("Rappel sonore indisponible. Active le son et réessaie.");
  }

  function enableAudio() {
    try {
      const audio = (audioRef.current ??= new AudioContext());
      if (audio.state === "running") {
        setAudioWarning("");
      } else {
        void audio
          .resume()
          .then(() => {
            if (audio.state === "running") setAudioWarning("");
            else audioError(new Error("Le son est suspendu."));
          })
          .catch(audioError);
      }
    } catch (error) {
      audioError(error);
    }
  }

  useEffect(() => {
    if (!remindMissing) {
      setMissingNotice(false);
      return;
    }
    return scheduleSelectionReminder(() => {
      setMissingNotice(true);
      const audio = audioRef.current;
      if (!audio || audio.state !== "running") {
        setAudioWarning(
          "Rappel sonore indisponible. Active le son et réessaie.",
        );
        return;
      }
      try {
        const oscillator = audio.createOscillator();
        const volume = audio.createGain();
        const now = audio.currentTime;
        volume.gain.setValueAtTime(0.0001, now);
        volume.gain.exponentialRampToValueAtTime(0.2, now + 0.02);
        volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
        oscillator.frequency.setValueAtTime(880, now);
        oscillator.connect(volume);
        volume.connect(audio.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.3);
      } catch (error) {
        audioError(error);
      }
    });
  }, [remindMissing]);

  useEffect(
    () => () => {
      const audio = audioRef.current;
      if (audio)
        void audio.close().catch((error: unknown) => {
          console.error("Fermeture du son impossible", error);
        });
    },
    [],
  );

  useEffect(() => {
    if (!fullNotice) return;
    const timer = window.setTimeout(() => setFullNotice(0), 2000);
    return () => window.clearTimeout(timer);
  }, [fullNotice]);

  function apply(next: Match) {
    if (next.phase === "live") enableAudio();
    let message = "";
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch (error) {
      console.error("Enregistrement du match impossible", error);
      message =
        "Sauvegarde impossible. Garde cette page ouverte pour ne pas perdre le match.";
    }
    setState({ game: next, warning: message });
    close();
    if (next.phase !== game.phase) window.scrollTo(0, 0);
  }

  return (
    <>
      <Header onHelp={() => show("help")} onReset={() => show("reset")} />
      <main className="wrap">
        <nav className="tabs" aria-label="Navigation principale">
          <button
            aria-current={page === "match" ? "page" : undefined}
            onClick={() => setPage("match")}
          >
            Match
          </button>
          <button
            aria-current={page === "players" ? "page" : undefined}
            onClick={() => setPage("players")}
          >
            Joueurs
          </button>
        </nav>
        {warning && <p role="alert">{warning}</p>}
        {live && audioWarning && (
          <div role="alert">
            <p>{audioWarning}</p>
            <button className="secondary" onClick={enableAudio}>
              Activer le son
            </button>
          </div>
        )}
        {remindMissing && missingNotice && (
          <div className="missing-notice" role="alert">
            <TriangleAlert aria-hidden="true" />
            <span>
              Il manque {5 - activeCount} joueur{activeCount < 4 ? "s" : ""} sur
              le terrain.
            </span>
          </div>
        )}
        {page === "players" ? (
          <section className="panel player-list">
            <h1>Joueurs</h1>
            <p>Prénoms disponibles pour composer l’effectif du match.</p>
            <ul>
              {playerNames.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </section>
        ) : game.phase === "roster" || game.phase === "lineup" ? (
          <Selection
            game={game}
            apply={apply}
            add={() => show("number")}
            chooseName={(number) => show({ number })}
          />
        ) : live ? (
          <Live
            game={game}
            frozenAt={
              modal && typeof modal === "object" && "stopAt" in modal
                ? modal.stopAt
                : null
            }
            fullNotice={fullNotice}
            onToggle={(n) => {
              if (canToggle(game, n)) apply(toggle(game, n, Date.now()));
              else setFullNotice((notice) => notice + 1);
            }}
            onPause={() => apply(pause(game, Date.now()))}
            onResume={() => apply(resume(game, Date.now()))}
          >
            <button
              className="secondary"
              disabled={!game.periods.at(-1)?.changes.length}
              onClick={() => apply(undo(game))}
            >
              <Undo2 />
              Annuler
            </button>
            <button
              className="primary"
              onClick={() => show({ stopAt: Date.now() })}
            >
              <Square size={16} fill="currentColor" />
              {endLabel}
            </button>
          </Live>
        ) : (
          <>
            <Hero
              label={
                finished
                  ? "Match terminé"
                  : `Après ${count <= 4 ? "le quart-temps" : "la prolongation"} ${count <= 4 ? count : count - 4}`
              }
              title={finished ? "Bilan du match" : "Temps de jeu"}
            >
              <span>
                <Clock3 />
                Minutes : secondes
              </span>
            </Hero>
            <section className="panel results">
              <h2>
                <ListOrdered />
                Temps par joueur
              </h2>
              <Results game={game} />
              <div className="footer">
                {finished ? (
                  <button className="primary" onClick={() => show("reset")}>
                    <Plus />
                    Nouveau match
                  </button>
                ) : (
                  <>
                    {count >= 4 && (
                      <button
                        className="secondary"
                        onClick={() => apply(prepare(game))}
                      >
                        <Plus />
                        Prolongation
                      </button>
                    )}
                    <button
                      className="primary"
                      onClick={() =>
                        count >= 4 ? show("finish") : apply(prepare(game))
                      }
                    >
                      {count >= 4 ? (
                        <>
                          <Flag />
                          Terminer le match
                        </>
                      ) : (
                        <>
                          {periodName(count + 1)}
                          <ArrowRight />
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </section>
          </>
        )}
      </main>
      {modal === "help" && (
        <Dialog title="Mode d’emploi" close={close}>
          <p>
            <strong>Avant le match.</strong> Sélectionne les maillots présents
            et associe un prénom à chacun, puis choisis le cinq de départ. Lance
            le quart au coup d’envoi.
          </p>
          <p>
            <strong>En jeu.</strong> Touche un numéro pour faire entrer ou
            sortir le joueur. Sors un joueur avant d’en faire entrer un autre
            lorsque cinq joueurs sont sur le terrain. « Annuler » efface le
            dernier changement. Un bip signale quatre joueurs sur le terrain
            pendant cinq secondes, sauf pendant une pause.
          </p>
          <p>
            <strong>Temps réel.</strong> Les arrêts de jeu comptent, sauf si tu
            appuies sur « Pause ». « Redémarrer » reprend les chronos. À la fin
            du quart, appuie sur « Fin du quart » puis confirme. Le temps
            s’arrête à la première touche.
          </p>
          <p>
            <strong>Sauvegarde.</strong> Seul le dernier match reste dans ce
            navigateur, à cette adresse.
          </p>
        </Dialog>
      )}
      {modal === "number" && (
        <Dialog title="Autre numéro" close={close}>
          <NumberForm game={game} add={(number) => show({ number })} />
        </Dialog>
      )}
      {modal && typeof modal === "object" && "number" in modal && (
        <Dialog title={`Prénom du numéro ${modal.number}`} close={close}>
          <p>Choisis un prénom disponible pour ce numéro.</p>
          <div className="name-options">
            {playerNames
              .filter((name) => !Object.values(game.names).includes(name))
              .map((name) => (
                <button
                  key={name}
                  className="secondary"
                  onClick={() => apply(addPlayer(game, modal.number, name))}
                >
                  {name}
                </button>
              ))}
          </div>
          {Object.keys(game.names).length === playerNames.length && (
            <p>Tous les prénoms sont déjà associés à un numéro.</p>
          )}
        </Dialog>
      )}
      {modal === "reset" && (
        <Dialog title="Nouveau match" close={close}>
          <p>
            Le match actuel et ses temps de jeu seront supprimés de ce
            téléphone.
          </p>
          <button
            className="primary"
            onClick={() => {
              setPage("match");
              apply(createMatch());
            }}
          >
            Effacer et recommencer
          </button>
        </Dialog>
      )}
      {modal && typeof modal === "object" && "stopAt" in modal && (
        <Dialog title={endLabel} close={close}>
          <p>
            Arrêter les compteurs à {clock(elapsed(game, modal.stopAt))} et
            passer au bilan de la période ?
          </p>
          <button
            className="primary"
            onClick={() => apply(stop(game, modal.stopAt))}
          >
            Confirmer la fin
          </button>
          <button className="secondary" onClick={close}>
            Continuer à jouer
          </button>
        </Dialog>
      )}
      {modal === "finish" && (
        <Dialog title="Fin du match" close={close}>
          <p>
            Confirme la fin du match s’il n’y a plus de prolongation à jouer.
          </p>
          <button className="primary" onClick={() => apply(finish(game))}>
            Voir le bilan final
          </button>
        </Dialog>
      )}
    </>
  );
}
