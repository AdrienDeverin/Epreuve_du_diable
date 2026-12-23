// Bagh-Chal (tigres et chèvres) : plateau de 5×5 points.
// 4 tigres aux coins, 20 chèvres posées une à une. Les tigres capturent en sautant.
import { WIN, type TwoPlayerGame } from '../../ai/minimax';

export type Side = 'chevre' | 'tigre';
export const GOATS = 20;
export const CAPTURES_TO_WIN = 5;
export const MAX_PLIES = 200;

const rc = (i: number) => [Math.floor(i / 5), i % 5] as const;
const id = (r: number, c: number) => r * 5 + c;
const inside = (r: number, c: number) => r >= 0 && r < 5 && c >= 0 && c < 5;

/** Directions possibles depuis chaque point (diagonales seulement sur les points « pairs »). */
export const DIRS: [number, number][][] = Array.from({ length: 25 }, (_, i) => {
  const [r, c] = rc(i);
  const d: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  if ((r + c) % 2 === 0) d.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  return d.filter(([dr, dc]) => inside(r + dr, c + dc));
});

/** Lignes du plateau, pour le dessin. */
export const EDGES: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (let i = 0; i < 25; i++) {
    const [r, c] = rc(i);
    for (const [dr, dc] of DIRS[i]) {
      const j = id(r + dr, c + dc);
      if (j > i) out.push([i, j]);
    }
  }
  return out;
})();

export type State = {
  board: (0 | 1 | 2)[]; // 0 vide, 1 chèvre, 2 tigre
  toPlace: number;
  captured: number;
  turn: Side;
  ply: number;
};

export type Move = { from?: number; to: number; over?: number };

export function initialState(): State {
  const board = Array(25).fill(0) as State['board'];
  for (const i of [0, 4, 20, 24]) board[i] = 2;
  return { board, toPlace: GOATS, captured: 0, turn: 'chevre', ply: 0 };
}

export function legalMoves(s: State): Move[] {
  const out: Move[] = [];
  if (s.turn === 'chevre') {
    if (s.toPlace > 0) {
      s.board.forEach((v, i) => { if (v === 0) out.push({ to: i }); });
      return out;
    }
    s.board.forEach((v, i) => {
      if (v !== 1) return;
      const [r, c] = rc(i);
      for (const [dr, dc] of DIRS[i]) {
        const j = id(r + dr, c + dc);
        if (s.board[j] === 0) out.push({ from: i, to: j });
      }
    });
    return out;
  }
  s.board.forEach((v, i) => {
    if (v !== 2) return;
    const [r, c] = rc(i);
    for (const [dr, dc] of DIRS[i]) {
      const j = id(r + dr, c + dc);
      if (s.board[j] === 0) out.push({ from: i, to: j });
      else if (s.board[j] === 1 && inside(r + 2 * dr, c + 2 * dc)) {
        const k = id(r + 2 * dr, c + 2 * dc);
        if (s.board[k] === 0) out.push({ from: i, to: k, over: j });
      }
    }
  });
  return out;
}

export function play(s: State, m: Move): State {
  const board = [...s.board] as State['board'];
  let { toPlace, captured } = s;
  if (s.turn === 'chevre') {
    if (m.from === undefined) { board[m.to] = 1; toPlace--; }
    else { board[m.from] = 0; board[m.to] = 1; }
  } else {
    board[m.from!] = 0; board[m.to] = 2;
    if (m.over !== undefined) { board[m.over] = 0; captured++; }
  }
  return { board, toPlace, captured, turn: s.turn === 'chevre' ? 'tigre' : 'chevre', ply: s.ply + 1 };
}

export type Outcome = { winner: Side | null; reason: string } | null;

export function outcome(s: State): Outcome {
  if (s.captured >= CAPTURES_TO_WIN) return { winner: 'tigre', reason: `${CAPTURES_TO_WIN} chèvres capturées` };
  if (legalMoves(s).length === 0) {
    return s.turn === 'tigre'
      ? { winner: 'chevre', reason: 'Les tigres sont bloqués' }
      : { winner: 'tigre', reason: 'Les chèvres ne peuvent plus bouger' };
  }
  if (s.ply >= MAX_PLIES) return { winner: null, reason: 'Partie trop longue' };
  return null;
}

/** Points de vue des tigres : captures, mobilité, menaces. */
function tigerScore(s: State): number {
  const asTiger: State = { ...s, turn: 'tigre' };
  const ms = legalMoves(asTiger);
  const jumps = ms.filter((m) => m.over !== undefined).length;
  let trapped = 0;
  s.board.forEach((v, i) => { if (v === 2 && !ms.some((m) => m.from === i)) trapped++; });
  return s.captured * 100 + ms.length * 2 + jumps * 12 - trapped * 15;
}

function evaluate(s: State): number {
  const o = outcome(s);
  if (o) {
    if (o.winner === null) return 0;
    return (o.winner === s.turn ? 1 : -1) * (WIN - s.ply);
  }
  const t = tigerScore(s);
  return s.turn === 'tigre' ? t : -t;
}

export const baghChalGame: TwoPlayerGame<State, Move> = {
  moves: legalMoves,
  play,
  isOver: (s) => outcome(s) !== null,
  evaluate,
};
