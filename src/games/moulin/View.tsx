import { useEffect, useMemo, useState } from 'react';
import { resultFromWinner } from '../../core/result';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { aiMove } from './ai';
import { countOf, initialState, legalMoves, outcome, play, POINTS, type Move, type Player, type State } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };

const NAMES: Record<Player, string> = { 1: 'Blancs', 2: 'Rouges' };

export function MoulinView({ settings, onRestart }: Props) {
  const vsAi = settings.mode === 'ia';
  const rng = useMemo(() => createRng(settings.seed), [settings.seed]);
  const { log, add } = useLog();
  const [state, setState] = useState<State>(initialState);
  const [from, setFrom] = useState<number | null>(null);
  const [pending, setPending] = useState<Move[] | null>(null); // coups qui attendent le choix du pion à retirer
  const [last, setLast] = useState<Move | null>(null);

  const result = outcome(state);
  const aiTurn = vsAi && state.turn === 2 && !result;
  const moves = useMemo(() => (result ? [] : legalMoves(state)), [state, result]);
  const placing = state.hand[state.turn - 1] > 0;

  const commit = (m: Move) => {
    add({ p: state.turn, ...m });
    setLast(m);
    setState((s) => play(s, m));
    setFrom(null);
    setPending(null);
  };

  // Tour de l'IA (petit délai pour voir le coup précédent)
  useEffect(() => {
    if (!aiTurn) return;
    const t = setTimeout(() => commit(aiMove(state, settings.difficulty, rng)), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiTurn, state]);

  const tap = (i: number) => {
    if (result || aiTurn) return;
    if (pending) {
      const m = pending.find((x) => x.remove === i);
      if (m) commit(m);
      return;
    }
    let cands: Move[] = [];
    if (placing) {
      cands = moves.filter((m) => m.to === i);
    } else if (state.board[i] === state.turn) {
      setFrom(i === from ? null : i);
      return;
    } else if (from !== null) {
      cands = moves.filter((m) => m.from === from && m.to === i);
    }
    if (cands.length === 0) return;
    if (cands[0].remove !== undefined) setPending(cands);
    else commit(cands[0]);
  };

  // Points où l'on peut cliquer (aide visuelle)
  const hints = new Set<number>(
    pending ? pending.map((m) => m.remove!) :
    from !== null ? moves.filter((m) => m.from === from).map((m) => m.to) : []
  );
  const preview = pending ? { ...pending[0] } : null; // pion déjà posé/déplacé avant de retirer
  const shownBoard = [...state.board];
  if (preview) {
    if (preview.from !== undefined) shownBoard[preview.from] = 0;
    shownBoard[preview.to] = state.turn;
  }

  const status = result
    ? result.winner === null ? `Match nul : ${result.reason.toLowerCase()}.`
      : vsAi ? (result.winner === 1 ? 'Victoire !' : 'Défaite.') + ` ${result.reason}.`
      : `${NAMES[result.winner]} gagnent. ${result.reason}.`
    : pending ? 'Moulin ! Choisis un pion adverse à retirer.'
    : aiTurn ? "L'IA réfléchit…"
    : `${vsAi ? 'À toi' : `Aux ${NAMES[state.turn]}`} : ${placing ? 'pose un pion' : from === null ? 'choisis un pion' : 'choisis où aller'}${!placing && countOf(state, state.turn) === 3 ? ' (vol libre)' : ''}`;

  return (
    <div>
      <div className="score">
        {([1, 2] as Player[]).map((p) => (
          <div key={p} className={state.turn === p && !result ? 'active' : ''}>
            <span className="muted small">{vsAi ? (p === 1 ? 'Toi' : 'IA') : NAMES[p]}</span>
            <b>{countOf(state, p)}</b>
            <div className="hand">
              {Array.from({ length: state.hand[p - 1] }, (_, i) => (
                <i key={i} style={{ background: p === 1 ? '#f3e9ee' : '#c3202f' }} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className={`banner ${result ? (result.winner === 1 || (!vsAi && result.winner) ? 'win' : result.winner ? 'lose' : '') : ''}`}>{status}</div>

      <div className="board">
        <svg className="lines" viewBox="-0.6 -0.6 7.2 7.2">
          <rect x={0} y={0} width={6} height={6} />
          <rect x={1} y={1} width={4} height={4} />
          <rect x={2} y={2} width={2} height={2} />
          <line x1={3} y1={0} x2={3} y2={2} /><line x1={3} y1={4} x2={3} y2={6} />
          <line x1={0} y1={3} x2={2} y2={3} /><line x1={4} y1={3} x2={6} y2={3} />
          {POINTS.map(([x, y], i) => {
            const v = shownBoard[i];
            const isLast = last && (last.to === i);
            return (
              <g key={i} onClick={() => tap(i)}>
                <circle cx={x} cy={y} r={0.45} fill="transparent" />
                {v === 0 && <circle className={`pt ${hints.has(i) ? 'hint' : ''}`} cx={x} cy={y} r={hints.has(i) ? 0.16 : 0.1} />}
                {v !== 0 && (
                  <circle
                    className={`stone${v} ${from === i ? 'stone-sel' : ''} ${pending && hints.has(i) ? 'stone-rm' : ''}`}
                    cx={x} cy={y} r={0.32}
                  />
                )}
                {isLast && v !== 0 && <circle className="last" cx={x} cy={y} r={0.42} />}
              </g>
            );
          })}
        </svg>
      </div>
      {pending && <button className="btn block" onClick={() => setPending(null)}>Annuler ce coup</button>}

      <GameFooter game="moulin" settings={settings} log={log} onRestart={onRestart} result={result && resultFromWinner(result.winner)} />
    </div>
  );
}
