// Pelouse (Laying Grass) : chacun étend son territoire avec des polyominos.
// Une pièce doit toucher son territoire par un côté et ne jamais toucher celui de l'adversaire.
// Score : côté du plus grand carré entièrement couvert.
import type { Rng } from '../../core/rng';

export const N = 14;
export const TURNS = 12; // pièces par joueur
export const QUEUE_VIEW = 5;

type Cells = [number, number][];
/** Formes de base (ligne, colonne). */
const BASE: Cells[] = [
  [[0, 0], [0, 1]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [0, 1], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 0], [0, 1], [1, 1], [1, 2]],
  [[0, 0], [1, 0], [2, 0], [2, 1]],
  [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]],
  [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]],
  [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]],
  [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]],
  [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
  [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]],
];

function normalize(c: Cells): Cells {
  const mr = Math.min(...c.map((p) => p[0])), mc = Math.min(...c.map((p) => p[1]));
  return c.map(([r, k]) => [r - mr, k - mc] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
/** Les 8 orientations (rotations, retournements) sans doublon. */
export const ORIENTATIONS: Cells[][] = BASE.map((shape) => {
  const out: Cells[] = [];
  const keys = new Set<string>();
  let cur = shape;
  for (let flip = 0; flip < 2; flip++) {
    for (let rot = 0; rot < 4; rot++) {
      const n = normalize(cur);
      const k = JSON.stringify(n);
      if (!keys.has(k)) { keys.add(k); out.push(n); }
      cur = cur.map(([r, c]) => [c, -r]);
    }
    cur = shape.map(([r, c]) => [r, -c]);
  }
  return out;
});

export type Bonus = 'echange' | 'pierre';
export type State = {
  grid: number[]; // 0 vide, 1 et 2 territoires, 9 pierre
  bonus: (Bonus | null)[];
  queue: number[]; // indices de formes à venir (commune aux deux joueurs)
  turn: 1 | 2;
  played: [number, number];
  coupons: [{ echange: number; pierre: number }, { echange: number; pierre: number }];
};

export type Move = { q: number; o: number; r: number; c: number } | { pass: true };

export const START: [number, number] = [2 * N + 2, 11 * N + 11];

export function initialState(rng: Rng): State {
  const grid = Array(N * N).fill(0);
  grid[START[0]] = 1;
  grid[START[1]] = 2;
  const bonus: (Bonus | null)[] = Array(N * N).fill(null);
  // Bonus placés en miroir pour l'équité
  let placed = 0;
  while (placed < 4) {
    const r = rng.int(1, N - 2), c = rng.int(1, N - 2);
    const i = r * N + c, j = (N - 1 - r) * N + (N - 1 - c);
    if (grid[i] || grid[j] || bonus[i] || bonus[j] || i === j) continue;
    const b: Bonus = placed % 2 ? 'pierre' : 'echange';
    bonus[i] = b; bonus[j] = b; placed++;
  }
  const queue = Array.from({ length: TURNS * 2 + QUEUE_VIEW + 2 }, () => rng.int(0, BASE.length - 1));
  return { grid, bonus, queue, turn: 1, played: [0, 0], coupons: [{ echange: 0, pierre: 0 }, { echange: 0, pierre: 0 }] };
}

export function cellsOf(m: { q: number; o: number; r: number; c: number }, s: State): number[] | null {
  const shape = ORIENTATIONS[s.queue[m.q]][m.o];
  const out: number[] = [];
  for (const [dr, dc] of shape) {
    const r = m.r + dr, c = m.c + dc;
    if (r < 0 || r >= N || c < 0 || c >= N) return null;
    out.push(r * N + c);
  }
  return out;
}

const NB = (i: number) => {
  const r = Math.floor(i / N), c = i % N;
  const out: number[] = [];
  if (r > 0) out.push(i - N);
  if (r < N - 1) out.push(i + N);
  if (c > 0) out.push(i - 1);
  if (c < N - 1) out.push(i + 1);
  return out;
};

export function isValid(s: State, cells: number[] | null): boolean {
  if (!cells) return false;
  const me = s.turn, foe = me === 1 ? 2 : 1;
  let touches = false;
  for (const i of cells) {
    if (s.grid[i] !== 0) return false;
    for (const j of NB(i)) {
      if (s.grid[j] === foe) return false;
      if (s.grid[j] === me) touches = true;
    }
  }
  return touches;
}

/** Placements possibles de la pièce n° q de la file (0 = la suivante). */
export function placements(s: State, q: number): Move[] {
  const out: Move[] = [];
  ORIENTATIONS[s.queue[q]].forEach((shape, o) => {
    const h = Math.max(...shape.map((p) => p[0])), w = Math.max(...shape.map((p) => p[1]));
    for (let r = 0; r + h < N; r++) for (let c = 0; c + w < N; c++) {
      const m = { q, o, r, c };
      if (isValid(s, cellsOf(m, s))) out.push(m);
    }
  });
  return out;
}

export function play(s: State, m: Move): State {
  const p = s.turn - 1;
  const grid = [...s.grid];
  const bonus = [...s.bonus];
  const coupons = [{ ...s.coupons[0] }, { ...s.coupons[1] }] as State['coupons'];
  const queue = [...s.queue];
  if (!('pass' in m)) {
    const cells = cellsOf(m, s)!;
    for (const i of cells) {
      grid[i] = s.turn;
      if (bonus[i]) { coupons[p][bonus[i]!]++; bonus[i] = null; }
    }
    if (m.q > 0) coupons[p].echange--; // pièce choisie plus loin dans la file : coupon utilisé
    queue.splice(m.q, 1);
  } else {
    queue.splice(0, 1);
  }
  const played: [number, number] = [...s.played];
  played[p]++;
  return { grid, bonus, queue, coupons, played, turn: s.turn === 1 ? 2 : 1 };
}

/** Poser une pierre (coupon) : bloque une case vide. Ne compte pas comme un tour. */
export function placeStone(s: State, cell: number): State {
  if (s.grid[cell] !== 0 || s.coupons[s.turn - 1].pierre <= 0) throw new Error('Pierre impossible');
  const grid = [...s.grid];
  grid[cell] = 9;
  const coupons = [{ ...s.coupons[0] }, { ...s.coupons[1] }] as State['coupons'];
  coupons[s.turn - 1].pierre--;
  return { ...s, grid, coupons };
}

/** Côté du plus grand carré entièrement à `who`. */
export function bestSquare(grid: number[], who: number): number {
  const dp = new Array(N * N).fill(0);
  let best = 0;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const i = r * N + c;
    if (grid[i] !== who) continue;
    dp[i] = r && c ? 1 + Math.min(dp[i - N], dp[i - 1], dp[i - N - 1]) : 1;
    if (dp[i] > best) best = dp[i];
  }
  return best;
}

export const isOver = (s: State) => s.played[0] >= TURNS && s.played[1] >= TURNS;

export function result(s: State) {
  const sq = [bestSquare(s.grid, 1), bestSquare(s.grid, 2)];
  const area = [s.grid.filter((v) => v === 1).length, s.grid.filter((v) => v === 2).length];
  const winner: 1 | 2 | null = sq[0] !== sq[1] ? (sq[0] > sq[1] ? 1 : 2) : area[0] !== area[1] ? (area[0] > area[1] ? 1 : 2) : null;
  return { sq, area, winner };
}
