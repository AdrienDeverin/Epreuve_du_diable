import { useEffect, useMemo, useState } from 'react';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { aiMove } from './ai';
import { CAPTURES_TO_WIN, EDGES, initialState, legalMoves, outcome, play, type Move, type Side, type State } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };
const LABEL: Record<Side, string> = { chevre: 'Chèvres', tigre: 'Tigres' };

export function BaghChalView({ settings, onRestart }: Props) {
  const vsAi = settings.mode === 'ia' || settings.mode === 'solo';
  // Mode « ia » : tu joues les chèvres ; mode « solo » : tu joues les tigres
  const human: Side | null = settings.mode === 'ia' ? 'chevre' : settings.mode === 'solo' ? 'tigre' : null;
  const rng = useMemo(() => createRng(settings.seed), [settings.seed]);
  const { log, add } = useLog();
  const [state, setState] = useState<State>(initialState);
  const [from, setFrom] = useState<number | null>(null);
  const [last, setLast] = useState<Move | null>(null);

  const result = outcome(state);
  const aiTurn = vsAi && state.turn !== human && !result;
  const moves = useMemo(() => (result ? [] : legalMoves(state)), [state, result]);

  const commit = (m: Move) => {
    add({ side: state.turn, ...m });
    setLast(m);
    setState((s) => play(s, m));
    setFrom(null);
  };

  useEffect(() => {
    if (!aiTurn) return;
    const t = setTimeout(() => commit(aiMove(state, settings.difficulty, rng)), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiTurn, state]);

  const placing = state.turn === 'chevre' && state.toPlace > 0;
  const mine = state.turn === 'chevre' ? 1 : 2;

  const tap = (i: number) => {
    if (result || aiTurn) return;
    if (placing) {
      const m = moves.find((x) => x.to === i);
      if (m) commit(m);
      return;
    }
    if (state.board[i] === mine) { setFrom(i === from ? null : i); return; }
    if (from !== null) {
      const m = moves.find((x) => x.from === from && x.to === i);
      if (m) commit(m);
    }
  };

  const hints = new Set(placing ? [] : from !== null ? moves.filter((m) => m.from === from).map((m) => m.to) : []);
  const xy = (i: number) => [i % 5, Math.floor(i / 5)] as const;

  const who = (s: Side) => (human ? (s === human ? 'Toi' : 'IA') : LABEL[s]);
  const status = result
    ? result.winner === null ? `Match nul : ${result.reason.toLowerCase()}.`
      : `${human ? (result.winner === human ? 'Victoire !' : 'Défaite.') : `Les ${LABEL[result.winner].toLowerCase()} gagnent.`} ${result.reason}.`
    : aiTurn ? "L'IA réfléchit…"
    : `${human ? 'À toi' : `Aux ${LABEL[state.turn].toLowerCase()}`} : ${placing ? 'pose une chèvre' : from === null ? `choisis ${state.turn === 'chevre' ? 'une chèvre' : 'un tigre'}` : 'choisis où aller'}`;
  const won = result && result.winner && (!human || result.winner === human);

  return (
    <div>
      <div className="score">
        <div className={state.turn === 'chevre' && !result ? 'active' : ''}>
          <span className="muted small">{who('chevre')} · chèvres</span>
          <b>{state.toPlace} à poser</b>
        </div>
        <div className={state.turn === 'tigre' && !result ? 'active' : ''}>
          <span className="muted small">{who('tigre')} · tigres</span>
          <b>{state.captured}/{CAPTURES_TO_WIN} prises</b>
        </div>
      </div>
      <div className={`banner ${result ? (won ? 'win' : result.winner ? 'lose' : '') : ''}`}>{status}</div>

      <div className="board">
        <svg className="lines" viewBox="-0.6 -0.6 5.2 5.2">
          {EDGES.map(([a, b]) => {
            const [x1, y1] = xy(a); const [x2, y2] = xy(b);
            return <line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
          {state.board.map((v, i) => {
            const [x, y] = xy(i);
            const isLast = last?.to === i;
            return (
              <g key={i} onClick={() => tap(i)}>
                <circle cx={x} cy={y} r={0.45} fill="transparent" />
                {v === 0 && <circle className={`pt ${hints.has(i) ? 'hint' : ''}`} cx={x} cy={y} r={hints.has(i) ? 0.12 : 0.07} />}
                {v === 1 && <circle className={`stone1 ${from === i ? 'stone-sel' : ''}`} cx={x} cy={y} r={0.26} />}
                {v === 2 && (
                  <g>
                    <circle className={`stone2 ${from === i ? 'stone-sel' : ''}`} cx={x} cy={y} r={0.34} />
                    <text x={x} y={y + 0.13} textAnchor="middle" fontSize="0.36" fontWeight="800" fill="#fff" pointerEvents="none">T</text>
                  </g>
                )}
                {isLast && v !== 0 && <circle className="last" cx={x} cy={y} r={0.42} />}
              </g>
            );
          })}
        </svg>
      </div>
      <GameFooter game="baghchal" settings={settings} log={log} onRestart={onRestart} result={result && (result.winner === null ? 'egalite' : won ? 'victoire' : 'defaite')} />
    </div>
  );
}
