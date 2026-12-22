// Hexagone : 19 cases numérotées à mémoriser, puis trouver 3 cases alignées
// et voisines dont la somme vaut la cible.
import type { Rng } from '../../core/rng';

export type Cell = { id: number; q: number; r: number };

/** Les 19 cases d'un hexagone de rayon 2, en coordonnées axiales (q, r). */
export const CELLS: Cell[] = (() => {
  const out: Cell[] = [];
  let id = 0;
  for (let r = -2; r <= 2; r++) {
    for (let q = -2; q <= 2; q++) {
      if (Math.abs(q + r) <= 2) out.push({ id: id++, q, r });
    }
  }
  return out;
})();

const byCoord = new Map(CELLS.map((c) => [`${c.q},${c.r}`, c.id]));

/** Les 3 directions d'alignement sur une grille hexagonale. */
const DIRS: [number, number][] = [[1, 0], [0, 1], [1, -1]];

/** Toutes les lignes de 3 cases voisines alignées (27 au total). */
export const LINES: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  for (const c of CELLS) {
    for (const [dq, dr] of DIRS) {
      const b = byCoord.get(`${c.q + dq},${c.r + dr}`);
      const e = byCoord.get(`${c.q + 2 * dq},${c.r + 2 * dr}`);
      if (b !== undefined && e !== undefined) out.push([c.id, b, e]);
    }
  }
  return out;
})();

export const ROUNDS = 10;

export type Board = number[]; // valeur de chaque case, indexée par id

export function newBoard(rng: Rng): Board {
  return CELLS.map(() => rng.int(1, 20));
}

export function lineSum(board: Board, line: readonly number[]): number {
  return line.reduce((s, id) => s + board[id], 0);
}

/** Cibles de la partie : sommes de lignes tirées au sort, sans doublon si possible. */
export function newTargets(board: Board, rng: Rng, rounds = ROUNDS): number[] {
  const sums = [...new Set(LINES.map((l) => lineSum(board, l)))];
  const shuffled = rng.shuffle(sums);
  const out: number[] = [];
  for (let i = 0; i < rounds; i++) out.push(shuffled[i % shuffled.length]);
  return out;
}

/** Les 3 cases choisies forment-elles une ligne (dans n'importe quel ordre) ? */
export function isLine(ids: readonly number[]): boolean {
  if (ids.length !== 3) return false;
  const key = [...ids].sort((a, b) => a - b).join();
  return LINES.some((l) => [...l].sort((a, b) => a - b).join() === key);
}

export function isCorrect(board: Board, ids: readonly number[], target: number): boolean {
  return isLine(ids) && lineSum(board, ids) === target;
}

export function solutions(board: Board, target: number): [number, number, number][] {
  return LINES.filter((l) => lineSum(board, l) === target);
}
