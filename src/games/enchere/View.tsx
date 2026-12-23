import { useEffect, useMemo, useRef, useState } from 'react';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { botHoldTime } from './ai';
import { formatTime, initialState, isOver, ranking, resolveRound, ROUNDS, type State } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };
type Phase = 'attente' | 'compte' | 'enchere' | 'resultat';
const COUNTDOWN = 3000;

export function EnchereView({ settings, onRestart }: Props) {
  const duo = settings.mode === 'duo';
  const rng = useMemo(() => createRng(settings.seed), [settings.seed]);
  const { log, add } = useLog();
  const [state, setState] = useState<State>(() => initialState(duo
    ? [{ name: 'Joueur 1', human: true }, { name: 'Joueur 2', human: true }, { name: 'Méphisto', human: false }]
    : [{ name: 'Toi', human: true }, { name: 'Méphisto', human: false }, { name: 'Lilith', human: false }]));
  const humans = state.players.flatMap((p, i) => (p.human ? [i] : []));

  const [phase, setPhase] = useState<Phase>('attente');
  const [, tick] = useState(0);
  const holding = useRef<Record<number, boolean>>({});
  const t0 = useRef(0);
  const countStart = useRef(0);
  const times = useRef<Record<number, number>>({});
  const botTimes = useRef<Record<number, number>>({});

  // Horloge d'affichage
  useEffect(() => {
    if (phase !== 'compte' && phase !== 'enchere') return;
    const id = setInterval(() => {
      const now = performance.now();
      if (phase === 'compte' && now - countStart.current >= COUNTDOWN) startClock();
      if (phase === 'enchere') {
        // Lâcher automatique quand la réserve est vide
        for (const i of humans) {
          if (times.current[i] === undefined && now - t0.current >= state.players[i].bank) release(i);
        }
      }
      tick((n) => n + 1);
    }, 50);
    return () => clearInterval(id);
  });

  function startClock() {
    t0.current = performance.now();
    times.current = {};
    botTimes.current = {};
    state.players.forEach((p, i) => { if (!p.human) botTimes.current[i] = botHoldTime(state, i, settings.difficulty, rng); });
    setPhase('enchere');
  }

  function finishIfDone() {
    if (!humans.every((i) => times.current[i] !== undefined)) return;
    const all = state.players.map((_, i) => times.current[i] ?? botTimes.current[i] ?? 0);
    add({ round: state.round, times: all.map((x) => Math.round(x)) });
    setState(resolveRound(state, all));
    setPhase('resultat');
  }

  function release(i: number) {
    if (phase === 'enchere' && times.current[i] === undefined) {
      times.current[i] = Math.min(performance.now() - t0.current, state.players[i].bank);
      finishIfDone();
    }
  }

  const down = (i: number) => (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    holding.current[i] = true;
    if (phase === 'attente' && humans.every((h) => holding.current[h])) {
      countStart.current = performance.now();
      setPhase('compte');
    }
    tick((n) => n + 1);
  };
  const up = (i: number) => () => {
    holding.current[i] = false;
    if (phase === 'compte') setPhase('attente'); // lâché avant le départ : on recommence
    if (phase === 'enchere') release(i);
    tick((n) => n + 1);
  };

  const now = performance.now();
  const last = state.history[state.history.length - 1];
  const over = isOver(state) && phase === 'resultat';

  return (
    <div>
      <div className="row spread" style={{ margin: '4px 0 8px' }}>
        <span className="muted">Manche <b style={{ color: 'var(--text)' }}>{Math.min(phase === 'resultat' ? state.round - 1 : state.round, ROUNDS)}</b> / {ROUNDS}</span>
        <span className="muted small">Réserves des autres : secrètes</span>
      </div>
      <div className="score">
        {state.players.map((p) => (
          <div key={p.name}>
            <span className="muted small">{p.name}</span>
            <b>{p.tokens} jeton{p.tokens > 1 ? 's' : ''}</b>
            <span className="muted small">{p.human ? formatTime(p.bank) : '???'}</span>
          </div>
        ))}
      </div>

      {phase !== 'resultat' && (
        <>
          <div className="banner">
            {phase === 'attente' && (duo ? 'Posez chacun un doigt sur votre zone et gardez-le appuyé.' : 'Pose ton doigt sur la zone et garde-le appuyé.')}
            {phase === 'compte' && `Départ dans ${Math.ceil((COUNTDOWN - (now - countStart.current)) / 1000)}…`}
            {phase === 'enchere' && 'Lâche quand tu veux : chaque seconde tenue est perdue !'}
          </div>
          <div className="row" style={{ gap: 10, alignItems: 'stretch' }}>
            {humans.map((i) => {
              const done = times.current[i] !== undefined;
              const elapsed = phase === 'enchere' ? (done ? times.current[i] : now - t0.current) : 0;
              return (
                <div
                  key={i}
                  className={`hold-zone ${holding.current[i] && !done ? 'on' : ''} ${done ? 'done' : ''}`}
                  onPointerDown={down(i)}
                  onPointerUp={up(i)}
                  onPointerCancel={up(i)}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <div className="muted small">{state.players[i].name}</div>
                  <div className="big">{phase === 'enchere' ? formatTime(elapsed) : holding.current[i] ? 'Prêt' : 'Appuie ici'}</div>
                  {done && <div className="small">Lâché</div>}
                </div>
              );
            })}
          </div>
        </>
      )}

      {phase === 'resultat' && last && (
        <div className="card" style={{ marginTop: 12 }}>
          <b>{last.winner === null ? 'Égalité : personne ne marque.' : `${state.players[last.winner].name} gagne la manche.`}</b>
          <ul className="rules">
            {state.players.map((p, i) => (
              <li key={p.name} style={{ color: last.winner === i ? 'var(--green)' : undefined }}>{p.name} : {formatTime(last.times[i])}</li>
            ))}
          </ul>
        </div>
      )}
      {phase === 'resultat' && !over && <button className="btn primary block" onClick={() => setPhase('attente')}>Manche suivante</button>}
      {over && (() => {
        const r = ranking(state);
        const meWin = duo || r[0].human;
        return <div className={`banner ${meWin ? 'win' : 'lose'}`}>{duo ? `${r[0].name} gagne avec ${r[0].tokens} jetons.` : r[0].human ? `Victoire avec ${r[0].tokens} jetons !` : `Défaite : ${r[0].name} gagne avec ${r[0].tokens} jetons.`}</div>;
      })()}
      <GameFooter game="enchere" settings={settings} log={log} onRestart={onRestart} result={over ? (ranking(state)[0].human ? 'victoire' : 'defaite') : null} />
    </div>
  );
}
