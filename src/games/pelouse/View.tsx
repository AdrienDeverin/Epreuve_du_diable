import { useEffect, useMemo, useState } from 'react';
import { resultFromWinner } from '../../core/result';
import { createRng } from '../../core/rng';
import type { GameSettings } from '../../core/types';
import { GameFooter } from '../../ui/GameFooter';
import { useLog } from '../../ui/useLog';
import { aiMove, aiStone } from './ai';
import { bestSquare, cellsOf, initialState, isOver, isValid, N, ORIENTATIONS, placements, placeStone, play, QUEUE_VIEW, result, TURNS, type State } from './rules';

type Props = { settings: GameSettings; onRestart: () => void };
const COL = { 1: '#e9dde3', 2: '#c3202f' } as const;

function Mini({ shape, size = 9, color = '#b39aa7' }: { shape: [number, number][]; size?: number; color?: string }) {
  const h = Math.max(...shape.map((p) => p[0])) + 1, w = Math.max(...shape.map((p) => p[1])) + 1;
  return (
    <svg width={w * size} height={h * size}>
      {shape.map(([r, c], k) => <rect key={k} x={c * size} y={r * size} width={size - 1} height={size - 1} rx={1.5} fill={color} />)}
    </svg>
  );
}

export function PelouseView({ settings, onRestart }: Props) {
  const vsAi = settings.mode === 'ia';
  const rng = useMemo(() => createRng(settings.seed + 1), [settings.seed]);
  const { log, add } = useLog();
  const [state, setState] = useState<State>(() => initialState(createRng(settings.seed)));
  const [q, setQ] = useState(0);
  const [o, setO] = useState(0);
  const [anchor, setAnchor] = useState<[number, number] | null>(null);
  const [stoneMode, setStoneMode] = useState(false);

  const over = isOver(state);
  const aiTurn = vsAi && state.turn === 2 && !over;
  const me = state.turn - 1;
  const coupons = state.coupons[me];
  const name = (p: 1 | 2) => (vsAi ? (p === 1 ? 'Toi' : 'IA') : `Joueur ${p}`);
  const canPlace = useMemo(() => (over ? true : placements(state, q).length > 0), [state, q, over]);

  const reset = () => { setQ(0); setO(0); setAnchor(null); setStoneMode(false); };

  useEffect(() => {
    if (!aiTurn) return;
    const t = setTimeout(() => {
      let s = state;
      if (s.coupons[1].pierre > 0) { const c = aiStone(s); if (c !== null) { add({ p: 2, pierre: c }); s = placeStone(s, c); } }
      const m = aiMove(s, settings.difficulty, rng);
      add({ p: 2, ...m });
      setState(play(s, m));
      reset();
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiTurn, state]);

  const shapes = ORIENTATIONS[state.queue[q]];
  const move = anchor ? { q, o: o % shapes.length, r: anchor[0], c: anchor[1] } : null;
  const preview = move ? cellsOf(move, state) : null;
  const valid = move ? isValid(state, preview) : false;

  const tap = (i: number) => {
    if (over || aiTurn) return;
    if (stoneMode) {
      if (state.grid[i] !== 0) return;
      add({ p: state.turn, pierre: i });
      setState(placeStone(state, i));
      setStoneMode(false);
      return;
    }
    // La première case de la forme se place sous le doigt
    const [dr, dc] = shapes[o % shapes.length][0];
    setAnchor([Math.floor(i / N) - dr, (i % N) - dc]);
  };

  const confirm = () => {
    if (!move || !valid) return;
    add({ p: state.turn, ...move });
    setState(play(state, move));
    reset();
  };
  const pass = () => { add({ p: state.turn, pass: true }); setState(play(state, { pass: true })); reset(); };

  const S = 24;
  const res = over ? result(state) : null;
  const sq = [bestSquare(state.grid, 1), bestSquare(state.grid, 2)];

  return (
    <div>
      <div className="score">
        {([1, 2] as const).map((p) => (
          <div key={p} className={state.turn === p && !over ? 'active' : ''}>
            <span className="muted small"><span style={{ color: COL[p] }}>■</span> {name(p)} · {state.played[p - 1]}/{TURNS}</span>
            <b>carré {sq[p - 1]}×{sq[p - 1]}</b>
            <span className="muted small">⇄ {state.coupons[p - 1].echange} · ▣ {state.coupons[p - 1].pierre}</span>
          </div>
        ))}
      </div>
      <div className={`banner ${res ? (res.winner === 1 || (!vsAi && res.winner) ? 'win' : res.winner ? 'lose' : '') : ''}`}>
        {res ? `${res.winner === null ? 'Égalité' : vsAi ? (res.winner === 1 ? 'Victoire !' : 'Défaite.') : `${name(res.winner)} gagne.`} Carrés ${res.sq[0]} contre ${res.sq[1]}.`
          : aiTurn ? "L'IA réfléchit…"
          : stoneMode ? 'Touche une case vide pour y poser ta pierre.'
          : !canPlace ? 'Cette pièce ne rentre nulle part : passe ton tour.'
          : anchor ? (valid ? 'Position valide : valide ou tourne la pièce.' : 'Position impossible : la pièce doit toucher ton territoire, sans toucher celui de l’adversaire.')
          : `${vsAi ? 'À toi' : `À ${name(state.turn)}`} : touche le plateau pour placer la pièce.`}
      </div>

      <div className="board">
        <svg viewBox={`-2 -2 ${N * S + 4} ${N * S + 4}`}>
          {state.grid.map((v, i) => {
            const x = (i % N) * S, y = Math.floor(i / N) * S;
            const inPrev = preview?.includes(i);
            const fill = v === 1 ? COL[1] : v === 2 ? COL[2] : v === 9 ? '#5c4a54' : '#2a1b24';
            return (
              <g key={i} onClick={() => tap(i)}>
                <rect x={x + 1} y={y + 1} width={S - 2} height={S - 2} rx={3} fill={fill} />
                {v === 0 && state.bonus[i] && <text x={x + S / 2} y={y + S / 2 + 5} textAnchor="middle" fontSize={14} fill="#e0b23a" fontWeight={800}>{state.bonus[i] === 'echange' ? '⇄' : '▣'}</text>}
                {v === 9 && <text x={x + S / 2} y={y + S / 2 + 5} textAnchor="middle" fontSize={13} fill="#b39aa7">▣</text>}
                {inPrev && <rect x={x + 1} y={y + 1} width={S - 2} height={S - 2} rx={3} fill={valid ? 'rgba(47,168,106,.75)' : 'rgba(214,40,57,.6)'} />}
              </g>
            );
          })}
        </svg>
      </div>

      {!over && !aiTurn && (
        <div className="card" style={{ marginTop: 10 }}>
          <div className="row spread">
            <b>Pièces à venir</b>
            <span className="muted small">{coupons.echange > 0 ? 'Coupon ⇄ : touche une pièce pour la prendre' : 'Tu joues la première'}</span>
          </div>
          <div className="row" style={{ marginTop: 8, gap: 10 }}>
            {state.queue.slice(0, QUEUE_VIEW).map((sid, k) => (
              <button key={k} className="btn" style={{ padding: 8, borderColor: k === q ? 'var(--red)' : undefined, opacity: k === 0 || coupons.echange > 0 ? 1 : 0.45 }}
                disabled={k > 0 && coupons.echange === 0} onClick={() => { setQ(k); setO(0); setAnchor(null); }}>
                <Mini shape={ORIENTATIONS[sid][0]} color={k === q ? '#ff5d6c' : '#b39aa7'} />
              </button>
            ))}
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn" style={{ flex: 1 }} onClick={() => setO((x) => (x + 1) % shapes.length)}>⟳ Tourner</button>
            <button className="btn primary" style={{ flex: 1 }} disabled={!valid} onClick={confirm}>Valider</button>
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            {coupons.pierre > 0 && <button className="btn" style={{ flex: 1 }} onClick={() => setStoneMode((m) => !m)}>{stoneMode ? 'Annuler la pierre' : `Poser une pierre (${coupons.pierre})`}</button>}
            {!canPlace && <button className="btn" style={{ flex: 1 }} onClick={pass}>Passer</button>}
          </div>
        </div>
      )}
      <p className="muted small">Cases ⇄ : coupon d'échange (choisir une pièce plus loin dans la file). Cases ▣ : coupon pierre (bloquer une case). Couvre-les pour les gagner.</p>
      <GameFooter game="pelouse" settings={settings} log={log} onRestart={onRestart} result={res && resultFromWinner(res.winner)} />
    </div>
  );
}
