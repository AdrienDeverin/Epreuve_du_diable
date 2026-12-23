import { useMemo, useRef, useState } from 'react';
import { newSeed } from '../core/rng';
import { DIFFICULTIES, type Difficulty, type GameResult } from '../core/types';
import { GAMES, type GameEntry } from '../games/registry';
import { MatchContext } from '../ui/MatchContext';
import { RulesOverlay } from '../ui/RulesPanel';
import {
  DAYS, finalRank, GAINS, isFinal, isWon, newCampaign, nextDay, opponent, PRISON_REWARD, PUZZLE_REWARD, puzzleOfDay,
  recordResult, standings, START_COINS, startMatch, today, type Campaign, type Match,
} from './rules';
import { loadCampaign, saveCampaign } from './storage';

const IDS = GAMES.map((g) => g.id);
const gameOf = (id: string): GameEntry => GAMES.find((g) => g.id === id)!;
const coinsLabel = (n: number) => `${n} pièce${Math.abs(n) > 1 ? 's' : ''}`;
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const RESULT_LABEL: Record<GameResult, string> = { victoire: 'Épreuve gagnée', egalite: 'Égalité', defaite: 'Épreuve perdue' };

/** Carte de l'accueil : commencer ou reprendre la campagne. */
export function CampaignCard({ onOpen }: { onOpen: () => void }) {
  const [c] = useState(() => loadCampaign(IDS));
  const status = !c ? 'Survis sept jours face à 7 rivaux : gagne des pièces, évite la prison.'
    : c.phase === 'fin' ? (isWon(c) ? 'Campagne gagnée ! Relance-en une nouvelle.' : `Campagne terminée à la ${finalRank(c)}e place. Retente ta chance.`)
    : `En cours : jour ${c.day} sur ${DAYS}, ${coinsLabel(c.candidates[0].coins)}.`;
  return (
    <button className="card game-card campaign-card" onClick={onOpen}>
      <div className="origin">Campagne solo</div>
      <h2>7 jours</h2>
      <p>{status}</p>
    </button>
  );
}

function Intro({ onStart }: { onStart: (d: Difficulty) => void }) {
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  return (
    <div>
      <div className="card">
        <b>Huit candidats, un seul vainqueur</b>
        <ul className="rules">
          <li>Chaque jour, une épreuve : victoire {signed(GAINS.victoire)}, égalité {signed(GAINS.egalite)}, défaite {signed(GAINS.defaite)}. Tout le monde commence avec {START_COINS} pièces.</li>
          <li>Le soir, les deux candidats les moins riches s'affrontent en prison. Le perdant est éliminé, l'autre gagne {PRISON_REWARD} pièces.</li>
          <li>Le jour {DAYS}, les deux derniers jouent la finale.</li>
          <li>En duel, une égalité profite au plus riche.</li>
        </ul>
        <p className="muted small" style={{ margin: '8px 0 0' }}>
          La progression est enregistrée sur cet appareil après chaque partie. Une partie quittée avant la fin est à recommencer.
        </p>
      </div>
      <label className="field">Difficulté</label>
      <div className="seg">
        {DIFFICULTIES.map((d) => (
          <button key={d.id} className={difficulty === d.id ? 'on' : ''} onClick={() => setDifficulty(d.id)}>{d.label}</button>
        ))}
      </div>
      <button className="btn primary block" style={{ marginTop: 18 }} onClick={() => onStart(difficulty)}>Commencer la campagne</button>
    </div>
  );
}

function DayTrack({ c }: { c: Campaign }) {
  return (
    <div className="day-track" role="img" aria-label={`Jour ${c.day} sur ${DAYS}`}>
      {Array.from({ length: DAYS }, (_, i) => {
        const log = c.days.find((d) => d.day === i + 1);
        const cls = log ? (log.out === 0 ? 'lost' : 'done') : '';
        return <span key={i} className={`${cls} ${i + 1 === c.day ? 'now' : ''}`}>{i + 1}</span>;
      })}
    </div>
  );
}

function Standings({ c }: { c: Campaign }) {
  const log = today(c);
  const alive = standings(c);
  const out = c.candidates.map((_, i) => i).filter((i) => c.candidates[i].outDay !== undefined)
    .sort((a, b) => c.candidates[b].outDay! - c.candidates[a].outDay!);
  return (
    <div className="card">
      <b>Classement</b>
      <ol className="standings">
        {[...alive, ...out].map((i, rank) => {
          const p = c.candidates[i];
          const gain = log && !isFinal(c) && (p.outDay === undefined || p.outDay === c.day) ? log.gains[i] : null;
          return (
            <li key={p.name} className={`${p.human ? 'me' : ''} ${p.outDay !== undefined ? 'out' : ''}`}>
              <span className="muted">{rank + 1}</span>
              <span className="name">
                {p.name}
                {p.outDay !== undefined ? <span className="muted small"> · éliminé·e jour {p.outDay}</span>
                  : c.phase === 'prison' && log?.duel?.includes(i) ? <span className="small" style={{ color: 'var(--red-soft)' }}> · en prison</span> : null}
              </span>
              {gain !== null && <span className="muted small">{signed(gain)}</span>}
              <b>{p.coins}</b>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function GameCard({ label, game, note, button, onPlay, onRules, secondary }: {
  label: string; game: GameEntry; note?: string; button: string; onPlay: () => void; onRules: () => void; secondary?: boolean;
}) {
  return (
    <div className="card">
      <div className="campaign-label">{label}</div>
      <div className="big" style={{ margin: '2px 0' }}>{game.name}</div>
      <p className="muted small" style={{ margin: '4px 0 12px' }}>{game.pitch}{note ? ` ${note}` : ''}</p>
      <div className="row">
        <button className="btn" onClick={onRules}>Règles</button>
        <button className={`btn ${secondary ? '' : 'primary'}`} style={{ flex: 1 }} onClick={onPlay}>{button}</button>
      </div>
    </div>
  );
}

/** Ce qui vient de se passer : résultat de l'épreuve, puis de la prison. */
function News({ c }: { c: Campaign }) {
  const name = (i: number) => c.candidates[i].name;
  if (c.phase === 'fin') {
    const rank = finalRank(c);
    return isWon(c)
      ? <div className="banner win">Tu remportes la campagne !</div>
      : <div className="banner lose">{isFinal(c) ? 'Finale perdue' : 'Tu es éliminé·e en prison'} : {rank}e place sur {c.candidates.length}.</div>;
  }
  const log = today(c);
  if (c.replay) return <div className="banner">Égalité parfaite, à pièces égales : le duel se rejoue.</div>;
  if (!log) return null;
  const main = `${RESULT_LABEL[log.result]} (${signed(log.gains[0])}).`;
  if (c.phase === 'prison') return <div className="banner lose">{main} Tu fais partie des deux moins riches : direction la prison.</div>;
  const [a, b] = log.duel!;
  const survivor = log.out === a ? b : a;
  return survivor === 0
    ? <div className="banner win">Tu survis à la prison (+{PRISON_REWARD}) ! {name(log.out!)} est éliminé·e.</div>
    : <div className="banner">{main} En prison, {name(survivor)} élimine {name(log.out!)}.</div>;
}

export function CampaignView({ onExit }: { onExit: () => void }) {
  const [campaign, setCampaign] = useState<Campaign | null>(() => loadCampaign(IDS));
  const current = useRef(campaign); // toujours à jour, même si deux résultats arrivent avant le rendu
  const [match, setMatch] = useState<Match | null>(null);
  const [rules, setRules] = useState<GameEntry | null>(null);
  const [saved, setSaved] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);

  const update = (c: Campaign) => {
    if (c === current.current) return;
    current.current = c;
    setSaved(saveCampaign(c));
    setCampaign(c);
  };
  const play = (puzzle = false) => {
    const s = current.current && startMatch(current.current, puzzle);
    if (!s) return;
    update(s.campaign);
    setMatch(s.match);
    window.scrollTo(0, 0);
  };

  const context = useMemo(() => match && {
    onResult: (r: GameResult) => { if (current.current) update(recordResult(current.current, match, r)); },
    onContinue: () => { setMatch(null); window.scrollTo(0, 0); },
  }, [match]);

  const overlay = rules && <RulesOverlay game={rules} onClose={() => setRules(null)} />;
  const warning = !saved && <div className="banner lose">Ce navigateur refuse d'enregistrer : la progression sera perdue à la fermeture.</div>;

  if (match && context) {
    const game = gameOf(match.gameId);
    return (
      <div>
        <div className="topbar">
          <button className="icon-btn" onClick={context.onContinue} aria-label="Retour à la campagne">←</button>
          <h1>{game.name}</h1>
          <button className="icon-btn" onClick={() => setRules(game)} aria-label="Règles">?</button>
        </div>
        {warning}
        <MatchContext.Provider value={context}>
          <game.View key={match.n} settings={match.settings} onRestart={context.onContinue} />
        </MatchContext.Provider>
        {overlay}
      </div>
    );
  }

  const c = campaign;
  const interrupted = c !== null && c.started > c.recorded;
  const rival = c && opponent(c);
  const puzzleId = c && puzzleOfDay(c);
  const puzzle = puzzleId ? GAMES.find((g) => g.id === puzzleId) : undefined;
  const against = c && rival !== null ? `Duel contre ${c.candidates[rival].name}.` : '';
  const note = `${against}${interrupted ? ' La dernière partie a été quittée avant la fin : elle repart de zéro.' : ''}`.trim();

  return (
    <div>
      <div className="topbar">
        <button className="icon-btn" onClick={onExit} aria-label="Accueil">←</button>
        <h1>Campagne « 7 jours »</h1>
      </div>
      {warning}
      {!c ? <Intro onStart={(d) => update(newCampaign(newSeed(), d))} /> : (
        <>
          <DayTrack c={c} />
          <div className="row spread" style={{ margin: '10px 0' }}>
            <span className="big">Jour {c.day}</span>
            <span className="muted small">{DIFFICULTIES.find((d) => d.id === c.difficulty)?.label} · <b style={{ color: 'var(--text)' }}>{coinsLabel(c.candidates[0].coins)}</b></span>
          </div>
          <News c={c} />
          {puzzle && (
            <GameCard secondary label={`Puzzle bonus · ${signed(PUZZLE_REWARD)} pièce`} game={puzzle} button="Tenter le puzzle"
              onPlay={() => play(true)} onRules={() => setRules(puzzle)} />
          )}
          {c.phase === 'epreuve' && (
            <GameCard label={isFinal(c) ? 'Finale' : 'Épreuve du jour'} game={gameOf(c.schedule[c.day - 1])} note={note}
              button={isFinal(c) ? 'Jouer la finale' : "Jouer l'épreuve"} onPlay={() => play()} onRules={() => setRules(gameOf(c.schedule[c.day - 1]))} />
          )}
          {c.phase === 'prison' && (
            <GameCard label="Prison · duel de survie" game={gameOf(c.prisons[c.day - 1])} note={note}
              button="Jouer ma survie" onPlay={() => play()} onRules={() => setRules(gameOf(c.prisons[c.day - 1]))} />
          )}
          {c.phase === 'nuit' && (
            <button className="btn primary block" style={{ marginBottom: 12 }} onClick={() => { update(nextDay(c)); window.scrollTo(0, 0); }}>
              Passer au jour {c.day + 1}
            </button>
          )}
          <Standings c={c} />
          {c.phase === 'fin' ? (
            <Intro onStart={(d) => { update(newCampaign(newSeed(), d)); window.scrollTo(0, 0); }} />
          ) : confirmReset ? (
            <div className="card">
              <b>Abandonner cette campagne ?</b>
              <p className="muted small">La progression sera perdue et une nouvelle campagne commencera, au même niveau.</p>
              <div className="row">
                <button className="btn" style={{ flex: 1 }} onClick={() => setConfirmReset(false)}>Garder</button>
                <button className="btn primary" style={{ flex: 1 }} onClick={() => { setConfirmReset(false); update(newCampaign(newSeed(), c.difficulty)); window.scrollTo(0, 0); }}>Recommencer</button>
              </div>
            </div>
          ) : (
            <button className="btn block" onClick={() => setConfirmReset(true)}>Recommencer la campagne</button>
          )}
          <p className="muted small center">Campagne n° {c.seed}</p>
        </>
      )}
      {overlay}
    </div>
  );
}
