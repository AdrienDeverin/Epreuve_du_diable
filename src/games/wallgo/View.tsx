import { useEffect, useMemo, useState } from 'react';
import { resultFromWinner } from '../../core/result';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { aiMove } from './ai';
import { blocked, initialState, legalMoves, N, outcome, play, rc, reachable, score, type Move, type Player, type Side, type State } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };
const SIDE_LABEL: Record<Side, string> = { N: '↑ Haut', S: '↓ Bas', O: '← Gauche', E: '→ Droite' };
const COLORS: Record<Player, string> = { 1: '#f3e9ee', 2: '#c3202f' };

export function WallGoView({ settings, onRestart }: Props) {
  const vsAi = settings.mode === 'ia';
  const rng = useMemo(() => createRng(settings.seed), [settings.seed]);
  const { log, add } = useLog();
  const [state, setState] = useState<State>(initialState);
  const [sel, setSel] = useState<number | null>(null); // pion choisi (0 ou 1)
  const [dest, setDest] = useState<number | null>(null);

  const result = outcome(state);
  const aiTurn = vsAi && state.turn === 2 && !result;
  const sc = score(state);
  const name = (p: Player) => (vsAi ? (p === 1 ? 'Toi' : 'IA') : p === 1 ? 'Blancs' : 'Rouges');

  const commit = (m: Move) => {
    add({ p: state.turn, ...m });
    setState(play(state, m));
    setSel(null);
    setDest(null);
  };

  useEffect(() => {
    if (!aiTurn) return;
    const t = setTimeout(() => commit(aiMove(state, settings.difficulty, rng)), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiTurn, state]);

  // Plus aucun coup possible : on passe automatiquement
  const moves = useMemo(() => (result ? [] : legalMoves(state)), [state, result]);
  useEffect(() => {
    if (!result && !aiTurn && moves.length === 1 && 'pass' in moves[0]) {
      const t = setTimeout(() => commit({ pass: true }), 800);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves, result, aiTurn]);

  const mine = state.pieces[state.turn - 1];
  const targets = sel !== null ? reachable(state, mine[sel]) : [];

  const tap = (i: number) => {
    if (result || aiTurn) return;
    const k = mine.indexOf(i);
    if (k >= 0 && dest === null) { setSel(k === sel ? null : k); return; }
    if (sel !== null && targets.includes(i)) setDest(i);
  };

  const S = 50;
  const status = result
    ? `${result.winner === null ? 'Égalité' : vsAi ? (result.winner === 1 ? 'Victoire !' : 'Défaite.') : `${name(result.winner)} gagnent.`} ${result.p1} cases contre ${result.p2}.`
    : aiTurn ? "L'IA réfléchit…"
    : dest !== null ? 'Choisis le côté où poser ton mur.'
    : sel !== null ? 'Choisis où aller (0 à 2 cases).'
    : `${vsAi ? 'À toi' : `Aux ${name(state.turn).toLowerCase()}`} : choisis un de tes pions.`;

  return (
    <div>
      <div className="score">
        {([1, 2] as Player[]).map((p) => (
          <div key={p} className={state.turn === p && !result ? 'active' : ''}>
            <span className="muted small"><span style={{ color: COLORS[p] }}>●</span> {name(p)}</span>
            <b>{p === 1 ? sc.p1 : sc.p2} cases</b>
          </div>
        ))}
      </div>
      <div className={`banner ${result ? (result.winner === 1 || (!vsAi && result.winner) ? 'win' : result.winner ? 'lose' : '') : ''}`}>{status}</div>

      <div className="board">
        <svg viewBox={`-6 -6 ${N * S + 12} ${N * S + 12}`}>
          {Array.from({ length: N * N }, (_, i) => {
            const [r, c] = rc(i);
            const o = sc.owner[i];
            const tint = o === 1 ? 'rgba(243,233,238,.13)' : o === 2 ? 'rgba(214,40,57,.22)' : 'transparent';
            const isTarget = targets.includes(i) && dest === null;
            return (
              <g key={i} onClick={() => tap(i)}>
                <rect x={c * S + 2} y={r * S + 2} width={S - 4} height={S - 4} rx={6} fill="#2a1b24" />
                <rect x={c * S + 2} y={r * S + 2} width={S - 4} height={S - 4} rx={6} fill={tint} />
                {isTarget && <circle cx={c * S + S / 2} cy={r * S + S / 2} r={6} fill="#ff5d6c" />}
                {dest === i && <rect x={c * S + 4} y={r * S + 4} width={S - 8} height={S - 8} rx={6} fill="none" stroke="#e0b23a" strokeWidth={3} />}
              </g>
            );
          })}
          {/* Murs */}
          {state.hWalls.map((w, k) => w && <line key={`h${k}`} x1={(k % N) * S} y1={(Math.floor(k / N) + 1) * S} x2={(k % N + 1) * S} y2={(Math.floor(k / N) + 1) * S} stroke="#e0b23a" strokeWidth={6} strokeLinecap="round" />)}
          {state.vWalls.map((w, k) => w && <line key={`v${k}`} x1={(k % (N - 1) + 1) * S} y1={Math.floor(k / (N - 1)) * S} x2={(k % (N - 1) + 1) * S} y2={(Math.floor(k / (N - 1)) + 1) * S} stroke="#e0b23a" strokeWidth={6} strokeLinecap="round" />)}
          {/* Pions */}
          {([1, 2] as Player[]).map((p) => state.pieces[p - 1].map((cell, k) => {
            let at = cell;
            if (p === state.turn && k === sel && dest !== null) at = dest; // aperçu du déplacement
            const [r, c] = rc(at);
            return (
              <circle key={`${p}-${k}`} cx={c * S + S / 2} cy={r * S + S / 2} r={S * 0.32} fill={COLORS[p]}
                stroke={p === state.turn && k === sel ? '#e0b23a' : '#3b2732'} strokeWidth={p === state.turn && k === sel ? 4 : 2}
                onClick={() => tap(cell)} />
            );
          }))}
        </svg>
      </div>

      {dest !== null && sel !== null && (
        <div className="card" style={{ marginTop: 10 }}>
          <div className="row">
            {(['N', 'S', 'O', 'E'] as Side[]).map((side) => (
              <button key={side} className="btn" style={{ flex: '1 1 40%' }} disabled={blocked(state, dest, side)}
                onClick={() => commit({ piece: sel, to: dest, wall: side })}>{SIDE_LABEL[side]}</button>
            ))}
          </div>
          <button className="btn block" style={{ marginTop: 8 }} onClick={() => setDest(null)}>Changer de case</button>
        </div>
      )}
      <p className="muted small">Fin de partie quand chaque zone fermée ne contient les pions que d'un seul joueur. Les zones gagnées se colorent.</p>
      <GameFooter game="wallgo" settings={settings} log={log} onRestart={onRestart} result={result && resultFromWinner(result.winner)} />
    </div>
  );
}
