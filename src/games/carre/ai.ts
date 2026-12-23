// Pas d'adversaire dans ce puzzle : l'« IA » est un solveur par déduction, qui sert à fabriquer
// des grilles à solution unique, trouvables sans deviner.
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { CELLS, isMagic, LINES, randomMagicSquare, TARGET, TOP_MIDDLE, type Board, type Puzzle } from './rules';

/**
 * Complète la grille par déductions sûres seulement ; renvoie null si elles ne suffisent pas.
 * - `facile` : une ligne à qui il manque un seul nombre.
 * - sinon, en plus : les paires possibles d'une ligne à qui il en manque deux,
 *   et les nombres qui n'ont plus qu'une case possible.
 * Une grille complétée ainsi n'a qu'une solution.
 */
export function solve(givens: Board, facile = false): Board | null {
  const board = [...givens];
  const options = board.map((n) => new Set(n ? [n] : Array.from({ length: CELLS }, (_, i) => i + 1).filter((v) => !givens.includes(v))));
  let left = board.filter((n) => n === 0).length;
  let progress = true;

  const put = (cell: number, n: number) => {
    board[cell] = n;
    options.forEach((o, i) => { if (i === cell) { o.clear(); o.add(n); } else o.delete(n); });
    left--;
    progress = true;
  };
  const keep = (cell: number, ok: (n: number) => boolean) => {
    for (const n of [...options[cell]]) if (!ok(n)) { options[cell].delete(n); progress = true; }
  };

  while (left > 0 && progress) {
    progress = false;
    for (const line of LINES) {
      const empty = line.cells.filter((cell) => board[cell] === 0);
      const rest = TARGET - line.cells.reduce((sum, cell) => sum + board[cell], 0);
      if (empty.length === 1) {
        if (!options[empty[0]].has(rest)) return null;
        put(empty[0], rest);
      } else if (empty.length === 2 && !facile) {
        const [a, b] = empty;
        keep(a, (n) => rest - n !== n && options[b].has(rest - n));
        keep(b, (n) => rest - n !== n && options[a].has(rest - n));
      }
    }
    if (facile) continue;
    for (let cell = 0; cell < CELLS; cell++) {
      if (board[cell] === 0 && options[cell].size === 1) put(cell, [...options[cell]][0]);
    }
    for (let n = 1; n <= CELLS; n++) {
      if (board.includes(n)) continue;
      const places = options.flatMap((o, cell) => (o.has(n) ? [cell] : []));
      if (places.length === 0) return null;
      if (places.length === 1) put(places[0], n);
    }
  }
  return isMagic(board) ? board : null;
}

/** Nombre de cases à trouver, au plus. Au niveau Diable, seul le 1 est donné. */
export const HOLES: Record<Exclude<Difficulty, 'diable'>, number> = { facile: 12, normal: 20 };

export function createPuzzle(rng: Rng, difficulty: Difficulty): Puzzle {
  const solution = randomMagicSquare(rng, difficulty === 'diable');
  if (difficulty === 'diable') {
    return { solution, givens: solution.map((n, cell) => (cell === TOP_MIDDLE ? n : 0)), unique: false };
  }
  // On retire les nombres un par un, tant que la grille reste trouvable par déduction
  const givens = [...solution];
  let holes = 0;
  for (const cell of rng.shuffle(solution.map((_, i) => i))) {
    if (holes === HOLES[difficulty]) break;
    givens[cell] = 0;
    if (solve(givens, difficulty === 'facile')) holes++;
    else givens[cell] = solution[cell];
  }
  return { solution, givens, unique: true };
}
