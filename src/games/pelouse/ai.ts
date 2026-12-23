// IA de Pelouse : elle essaie tous les placements et note chacun
// (taille du carré, remplissage autour, gêne pour l'adversaire).
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { bestSquare, cellsOf, N, placements, play, QUEUE_VIEW, type Move, type State } from './rules';

/** Meilleur remplissage d'une fenêtre k×k par `who` (mesure le potentiel de carré). */
function windowFill(grid: number[], who: number, k: number): number {
  let best = 0;
  for (let r = 0; r + k <= N; r++) for (let c = 0; c + k <= N; c++) {
    let n = 0, bad = false;
    for (let dr = 0; dr < k && !bad; dr++) for (let dc = 0; dc < k; dc++) {
      const v = grid[(r + dr) * N + c + dc];
      if (v === who) n++; else if (v !== 0) { bad = true; break; }
    }
    if (!bad && n > best) best = n;
  }
  return best;
}

function frontier(grid: number[], who: number): number {
  let n = 0;
  for (let i = 0; i < N * N; i++) {
    if (grid[i] !== 0) continue;
    const r = Math.floor(i / N), c = i % N;
    if ((r > 0 && grid[i - N] === who) || (r < N - 1 && grid[i + N] === who) || (c > 0 && grid[i - 1] === who) || (c < N - 1 && grid[i + 1] === who)) n++;
  }
  return n;
}

function value(s: State, m: Move, difficulty: Difficulty): number {
  const next = play(s, m);
  const me = s.turn, foe = me === 1 ? 2 : 1;
  const sq = bestSquare(next.grid, me);
  let v = sq * 30 + windowFill(next.grid, me, sq + 1) * 2 + windowFill(next.grid, me, sq + 2);
  if (!('pass' in m)) for (const i of cellsOf(m, s)!) if (s.bonus[i]) v += 6;
  if (difficulty === 'diable') v -= frontier(next.grid, foe) * 0.4;
  if (!('pass' in m) && m.q > 0) v -= 8; // garder les coupons sauf vrai gain
  return v;
}

export function aiMove(s: State, difficulty: Difficulty, rng: Rng): Move {
  const qs = s.coupons[s.turn - 1].echange > 0 && difficulty !== 'facile' ? Array.from({ length: QUEUE_VIEW }, (_, q) => q) : [0];
  const all: Move[] = qs.flatMap((q) => placements(s, q));
  if (all.length === 0) return { pass: true };
  const scored = all.map((m) => ({ m, v: value(s, m, difficulty) + rng.next() * (difficulty === 'facile' ? 25 : 0.5) }));
  scored.sort((a, b) => b.v - a.v);
  return scored[0].m;
}

/** Où l'IA pose une pierre : sur la case libre qui gêne le plus l'adversaire. */
export function aiStone(s: State): number | null {
  const foe = s.turn === 1 ? 2 : 1;
  let best: number | null = null, bestV = -Infinity;
  for (let i = 0; i < N * N; i++) {
    if (s.grid[i] !== 0) continue;
    const g = [...s.grid]; g[i] = 9;
    const v = -frontier(g, foe) - windowFill(g, foe, bestSquare(s.grid, foe) + 1) * 2;
    if (v > bestV) { bestV = v; best = i; }
  }
  return best;
}
