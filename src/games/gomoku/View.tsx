import { useEffect, useMemo, useRef, useState } from 'react';
import { resultFromWinner } from '../../core/result';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { aiAction, updateMemory, type Memory } from './ai';
import { claim, initialState, N, place, type State } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };

export function GomokuView({ settings, onRestart }: Props) {
  const vsAi = settings.mode === 'ia';
  const rng = useMemo(() => createRng(settings.seed), [settings.seed]);
  const { log, add } = useLog();
  const [state, setState] = useState<State>(initialState);
  const [last, setLast] = useState<number | null>(null);
  const [claiming, setClaiming] = useState<number[] | null>(null);
  const memory = useRef<Memory>(Array(N * N).fill(0));

  const aiTurn = vsAi && state.turn === 2 && !state.result;
  const name = (p: 1 | 2) => (vsAi ? (p === 1 ? 'Toi' : "L'IA") : `Joueur ${p}`);

  const doPlace = (cell: number) => {
    add({ p: state.turn, pose: cell });
    const next = place(state, cell);
    if (vsAi) memory.current = updateMemory(memory.current, next, cell, settings.difficulty, rng);
    setLast(cell);
    setState(next);
  };

  useEffect(() => {
    if (!aiTurn) return;
    const t = setTimeout(() => {
      const a = aiAction(state, memory.current, 2, settings.difficulty, rng);
      if (a.type === 'claim') { add({ p: 2, annonce: a.cells }); setState(claim(state, a.cells)); }
      else doPlace(a.cell);
    }, 550);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiTurn, state]);

  const tap = (i: number) => {
    if (state.result || aiTurn) return;
    if (claiming) {
      if (state.cells[i] === 0) return;
      setClaiming((c) => (c!.includes(i) ? c!.filter((x) => x !== i) : c!.length < 5 ? [...c!, i] : c));
      return;
    }
    if (state.cells[i] === 0) doPlace(i);
  };

  const r = state.result;
  const reveal = !!r; // fin de partie : on dévoile à qui sont les pierres
  const status = r
    ? `${r.winner === null ? 'Match nul' : vsAi ? (r.winner === 1 ? 'Victoire !' : 'Défaite.') : `${name(r.winner)} gagne.`} ${r.reason}.`
    : claiming ? `Annonce : touche 5 pierres alignées à toi (${claiming.length}/5).`
    : aiTurn ? "L'IA réfléchit…"
    : `${vsAi ? 'À toi' : `À ${name(state.turn)}`} : pose une pierre, ou annonce « Gomoku ».`;

  const S = 30;
  return (
    <div>
      <div className={`banner ${r ? (r.winner === 1 || (!vsAi && r.winner) ? 'win' : r.winner ? 'lose' : '') : ''}`}>{status}</div>
      <div className="board">
        <svg viewBox={`${-S / 2} ${-S / 2} ${N * S} ${N * S}`}>
          {Array.from({ length: N }, (_, k) => (
            <g key={k}>
              <line x1={0} y1={k * S} x2={(N - 1) * S} y2={k * S} strokeWidth={1.2} stroke="#6f5562" />
              <line x1={k * S} y1={0} x2={k * S} y2={(N - 1) * S} strokeWidth={1.2} stroke="#6f5562" />
            </g>
          ))}
          {state.cells.map((v, i) => {
            const x = (i % N) * S, y = Math.floor(i / N) * S;
            const sel = claiming?.includes(i);
            const inLine = r?.line?.includes(i);
            const fill = !v ? 'transparent' : reveal ? (v === 1 ? '#f3e9ee' : '#c3202f') : '#8f7f88';
            return (
              <g key={i} onClick={() => tap(i)}>
                <rect x={x - S / 2} y={y - S / 2} width={S} height={S} fill="transparent" />
                {v !== 0 && <circle cx={x} cy={y} r={S * 0.42} fill={fill} stroke={sel || inLine ? '#e0b23a' : '#3b2732'} strokeWidth={sel || inLine ? 4 : 1.5} />}
                {last === i && v !== 0 && !reveal && <circle cx={x} cy={y} r={4} fill="#120b10" />}
              </g>
            );
          })}
        </svg>
      </div>
      {!r && !aiTurn && (
        claiming ? (
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn" style={{ flex: 1 }} onClick={() => setClaiming(null)}>Annuler</button>
            <button className="btn primary" style={{ flex: 1 }} disabled={claiming.length !== 5} onClick={() => { add({ p: state.turn, annonce: claiming }); setState(claim(state, claiming)); setClaiming(null); }}>
              Valider l'annonce
            </button>
          </div>
        ) : (
          <button className="btn block" style={{ marginTop: 10 }} onClick={() => setClaiming([])}>Annoncer « Gomoku »</button>
        )
      )}
      <p className="muted small">Toutes les pierres sont grises : retiens les tiennes. Une annonce fausse fait perdre immédiatement. Couleurs dévoilées en fin de partie (blanc : {name(1)}, rouge : {name(2)}).</p>
      <GameFooter game="gomoku" settings={settings} log={log} onRestart={onRestart} result={r && resultFromWinner(r.winner)} />
    </div>
  );
}
