// Wall Go : plateau de 7×7, 2 pions chacun. À son tour, on déplace un pion de 0 à 2 cases
// (sans traverser mur ni pion) puis on pose un mur sur un côté de la case d'arrivée.
// Fin quand chaque zone fermée ne contient les pions que d'un seul joueur.
// Score : nombre de cases de ses zones.
import { WIN, type TwoPlayerGame } from '../../ai/minimax';

export const N = 7;
export type Side = 'N' | 'S' | 'E' | 'O';
export type Player = 1 | 2;

export type State = {
  pieces: [number[], number[]]; // cases des pions du joueur 1, puis du joueur 2
  hWalls: boolean[]; // mur entre (r,c) et (r+1,c) : index r*N+c, r < N-1
  vWalls: boolean[]; // mur entre (r,c) et (r,c+1) : index r*(N-1)+c, c < N-1
  turn: Player;
  ply: number;
  passes: number;
};

export type Move = { piece: number; to: number; wall: Side } | { pass: true };

export const rc = (i: number) => [Math.floor(i / N), i % N] as const;
export const id = (r: number, c: number) => r * N + c;

export function initialState(): State {
  return {
    pieces: [[id(1, 1), id(5, 5)], [id(1, 5), id(5, 1)]],
    hWalls: Array(N * (N - 1)).fill(false),
    vWalls: Array(N * (N - 1)).fill(false),
    turn: 1, ply: 0, passes: 0,
  };
}

/** Y a-t-il un mur (ou le bord) du côté `side` de la case i ? */
export function blocked(s: State, i: number, side: Side): boolean {
  const [r, c] = rc(i);
  switch (side) {
    case 'N': return r === 0 || s.hWalls[(r - 1) * N + c];
    case 'S': return r === N - 1 || s.hWalls[r * N + c];
    case 'O': return c === 0 || s.vWalls[r * (N - 1) + c - 1];
    case 'E': return c === N - 1 || s.vWalls[r * (N - 1) + c];
  }
}

const STEP: Record<Side, [number, number]> = { N: [-1, 0], S: [1, 0], O: [0, -1], E: [0, 1] };
export const SIDES: Side[] = ['N', 'S', 'E', 'O'];

export function neighbors(s: State, i: number): number[] {
  const [r, c] = rc(i);
  return SIDES.filter((d) => !blocked(s, i, d)).map((d) => id(r + STEP[d][0], c + STEP[d][1]));
}

/** Cases atteignables en 0 à 2 pas, sans traverser de pion. */
export function reachable(s: State, from: number): number[] {
  const occupied = new Set([...s.pieces[0], ...s.pieces[1]]);
  occupied.delete(from);
  const seen = new Set([from]);
  let frontier = [from];
  for (let step = 0; step < 2; step++) {
    const next: number[] = [];
    for (const i of frontier) for (const j of neighbors(s, i)) {
      if (!seen.has(j) && !occupied.has(j)) { seen.add(j); next.push(j); }
    }
    frontier = next;
  }
  return [...seen];
}

export function legalMoves(s: State): Move[] {
  const out: Move[] = [];
  s.pieces[s.turn - 1].forEach((from, piece) => {
    for (const to of reachable(s, from)) {
      for (const wall of SIDES) if (!blocked(s, to, wall)) out.push({ piece, to, wall });
    }
  });
  return out.length ? out : [{ pass: true }];
}

export function play(s: State, m: Move): State {
  const turn: Player = s.turn === 1 ? 2 : 1;
  if ('pass' in m) return { ...s, turn, ply: s.ply + 1, passes: s.passes + 1 };
  const pieces: [number[], number[]] = [[...s.pieces[0]], [...s.pieces[1]]];
  pieces[s.turn - 1][m.piece] = m.to;
  const hWalls = [...s.hWalls], vWalls = [...s.vWalls];
  const [r, c] = rc(m.to);
  if (m.wall === 'N') hWalls[(r - 1) * N + c] = true;
  if (m.wall === 'S') hWalls[r * N + c] = true;
  if (m.wall === 'O') vWalls[r * (N - 1) + c - 1] = true;
  if (m.wall === 'E') vWalls[r * (N - 1) + c] = true;
  return { pieces, hWalls, vWalls, turn, ply: s.ply + 1, passes: 0 };
}

/** Zones fermées du plateau. */
export function regions(s: State): number[][] {
  const seen = new Array(N * N).fill(false);
  const out: number[][] = [];
  for (let i = 0; i < N * N; i++) {
    if (seen[i]) continue;
    const zone: number[] = [];
    const stack = [i];
    seen[i] = true;
    while (stack.length) {
      const k = stack.pop()!;
      zone.push(k);
      for (const j of neighbors(s, k)) if (!seen[j]) { seen[j] = true; stack.push(j); }
    }
    out.push(zone);
  }
  return out;
}

export type Score = { p1: number; p2: number; over: boolean; owner: (0 | 1 | 2 | 3)[] };

/** Propriétaire de chaque case (0 personne, 1, 2, 3 = zone partagée) et score. */
export function score(s: State): Score {
  const owner = new Array(N * N).fill(0) as Score['owner'];
  let p1 = 0, p2 = 0, over = true;
  for (const z of regions(s)) {
    const set = new Set(z);
    const a = s.pieces[0].some((p) => set.has(p));
    const b = s.pieces[1].some((p) => set.has(p));
    const o = a && b ? 3 : a ? 1 : b ? 2 : 0;
    if (o === 3) over = false;
    if (o === 1) p1 += z.length;
    if (o === 2) p2 += z.length;
    for (const k of z) owner[k] = o;
  }
  if (s.passes >= 2) over = true;
  return { p1, p2, over, owner };
}

export function outcome(s: State): { winner: Player | null; p1: number; p2: number } | null {
  const sc = score(s);
  if (!sc.over) return null;
  return { winner: sc.p1 > sc.p2 ? 1 : sc.p2 > sc.p1 ? 2 : null, p1: sc.p1, p2: sc.p2 };
}

/** Territoire « probable » : chaque case va au joueur dont un pion l'atteint en premier. */
function voronoi(s: State): number {
  const dist = (pl: 0 | 1) => {
    const d = new Array(N * N).fill(Infinity);
    const q = [...s.pieces[pl]];
    q.forEach((p) => (d[p] = 0));
    for (let h = 0; h < q.length; h++) for (const j of neighbors(s, q[h])) if (d[j] === Infinity) { d[j] = d[q[h]] + 1; q.push(j); }
    return d;
  };
  const d1 = dist(0), d2 = dist(1);
  let v = 0;
  for (let i = 0; i < N * N; i++) { if (d1[i] < d2[i]) v++; else if (d2[i] < d1[i]) v--; }
  return v;
}

function evaluate(s: State): number {
  const o = outcome(s);
  const sign = s.turn === 1 ? 1 : -1;
  if (o) return o.winner === null ? 0 : (o.winner === s.turn ? 1 : -1) * (WIN - s.ply + Math.abs(o.p1 - o.p2));
  const sc = score(s);
  return sign * (voronoi(s) + 2 * (sc.p1 - sc.p2));
}

export const wallGoGame: TwoPlayerGame<State, Move> = {
  moves: legalMoves,
  play,
  isOver: (s) => outcome(s) !== null,
  evaluate,
};
