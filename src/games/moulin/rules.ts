// Jeu du moulin (règles classiques) : 9 pions chacun, pose puis déplacement.
// Aligner 3 pions (« moulin ») permet de retirer un pion adverse.
import { WIN, type TwoPlayerGame } from '../../ai/minimax';

export type Player = 1 | 2;

/** Position de chaque point sur une grille 7×7, pour le dessin. */
export const POINTS: [number, number][] = [
  [0, 0], [3, 0], [6, 0],
  [1, 1], [3, 1], [5, 1],
  [2, 2], [3, 2], [4, 2],
  [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3],
  [2, 4], [3, 4], [4, 4],
  [1, 5], [3, 5], [5, 5],
  [0, 6], [3, 6], [6, 6],
];

export const ADJ: number[][] = [
  [1, 9], [0, 2, 4], [1, 14],
  [4, 10], [1, 3, 5, 7], [4, 13],
  [7, 11], [4, 6, 8], [7, 12],
  [0, 10, 21], [3, 9, 11, 18], [6, 10, 15], [8, 13, 17], [5, 12, 14, 20], [2, 13, 23],
  [11, 16], [15, 17, 19], [12, 16],
  [10, 19], [16, 18, 20, 22], [13, 19],
  [9, 22], [19, 21, 23], [14, 22],
];

export const MILLS: [number, number, number][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12, 13, 14], [15, 16, 17], [18, 19, 20], [21, 22, 23],
  [0, 9, 21], [3, 10, 18], [6, 11, 15], [1, 4, 7], [16, 19, 22], [8, 12, 17], [5, 13, 20], [2, 14, 23],
];

const MILLS_OF: number[][][] = POINTS.map((_, i) => MILLS.filter((m) => m.includes(i)));

export type State = {
  board: (0 | Player)[];
  hand: [number, number]; // pions restant à poser, joueur 1 puis 2
  turn: Player;
  ply: number;
  sinceCapture: number;
};

/** Un coup : poser (sans from) ou déplacer (avec from), avec éventuellement un pion adverse retiré. */
export type Move = { from?: number; to: number; remove?: number };

export const MAX_QUIET_PLIES = 60; // match nul après 60 demi-coups sans prise (hors pose)

export function initialState(): State {
  return { board: Array(24).fill(0), hand: [9, 9], turn: 1, ply: 0, sinceCapture: 0 };
}

export const other = (p: Player): Player => (p === 1 ? 2 : 1);
const handOf = (s: State, p: Player) => s.hand[p - 1];
export const countOf = (s: State, p: Player) => s.board.filter((v) => v === p).length;

function formsMill(board: (0 | Player)[], at: number, p: Player): boolean {
  return MILLS_OF[at].some((m) => m.every((i) => board[i] === p));
}

/** Pions adverses qu'on a le droit de retirer : hors moulin, sauf s'ils sont tous en moulin. */
export function removable(board: (0 | Player)[], victim: Player): number[] {
  const all = board.flatMap((v, i) => (v === victim ? [i] : []));
  const free = all.filter((i) => !formsMill(board, i, victim));
  return free.length > 0 ? free : all;
}

export function legalMoves(s: State): Move[] {
  const p = s.turn;
  const base: Move[] = [];
  if (handOf(s, p) > 0) {
    s.board.forEach((v, i) => { if (v === 0) base.push({ to: i }); });
  } else {
    const flying = countOf(s, p) === 3;
    s.board.forEach((v, from) => {
      if (v !== p) return;
      const targets = flying ? s.board.flatMap((w, i) => (w === 0 ? [i] : [])) : ADJ[from].filter((i) => s.board[i] === 0);
      for (const to of targets) base.push({ from, to });
    });
  }
  const out: Move[] = [];
  for (const m of base) {
    const b = [...s.board];
    if (m.from !== undefined) b[m.from] = 0;
    b[m.to] = p;
    if (formsMill(b, m.to, p)) {
      for (const r of removable(b, other(p))) out.push({ ...m, remove: r });
    } else {
      out.push(m);
    }
  }
  return out;
}

export function play(s: State, m: Move): State {
  const p = s.turn;
  const board = [...s.board];
  const hand: [number, number] = [...s.hand];
  if (m.from === undefined) hand[p - 1]--;
  else board[m.from] = 0;
  board[m.to] = p;
  if (m.remove !== undefined) board[m.remove] = 0;
  const placing = s.hand[0] > 0 || s.hand[1] > 0;
  return {
    board,
    hand,
    turn: other(p),
    ply: s.ply + 1,
    sinceCapture: m.remove !== undefined || placing ? 0 : s.sinceCapture + 1,
  };
}

export type Outcome = { winner: Player | null; reason: string } | null;

/** Résultat de la partie, ou null si elle continue. */
export function outcome(s: State): Outcome {
  for (const p of [1, 2] as Player[]) {
    if (countOf(s, p) + handOf(s, p) < 3) return { winner: other(p), reason: 'Moins de 3 pions' };
  }
  if (legalMoves(s).length === 0) return { winner: other(s.turn), reason: 'Plus aucun coup possible' };
  if (s.sinceCapture >= MAX_QUIET_PLIES) return { winner: null, reason: 'Trop longtemps sans prise' };
  return null;
}

/** Note de la position pour le joueur dont c'est le tour. */
function evaluate(s: State): number {
  const o = outcome(s);
  if (o) {
    if (o.winner === null) return 0;
    return (o.winner === s.turn ? 1 : -1) * (WIN - s.ply);
  }
  const me = s.turn;
  const op = other(me);
  let v = 10 * (countOf(s, me) + handOf(s, me) - countOf(s, op) - handOf(s, op));
  // Moulins « presque faits » : 2 pions et une case libre
  for (const m of MILLS) {
    const mine = m.filter((i) => s.board[i] === me).length;
    const theirs = m.filter((i) => s.board[i] === op).length;
    const empty = 3 - mine - theirs;
    if (empty === 1 && mine === 2) v += 2;
    if (empty === 1 && theirs === 2) v -= 2;
  }
  return v;
}

export const moulinGame: TwoPlayerGame<State, Move> = {
  moves: legalMoves,
  play,
  isOver: (s) => outcome(s) !== null,
  evaluate,
};
