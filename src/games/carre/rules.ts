// Carré magique 7×7 : placer les nombres de 1 à 49, une fois chacun, pour que chaque ligne,
// chaque colonne et les deux grandes diagonales fassent 175. Règles pures, sans interface.
import type { Rng } from '../../core/rng';

export const SIZE = 7;
export const CELLS = SIZE * SIZE;
export const TARGET = 175; // (1 + 2 + … + 49) / 7
/** Case du haut, au milieu : c'est là que le 1 est imposé au niveau Diable. */
export const TOP_MIDDLE = 3;

/** 49 cases, ligne par ligne ; 0 = case vide. */
export type Board = number[];
export type Line = { id: string; kind: 'ligne' | 'colonne' | 'diagonale'; cells: number[] };

const range = Array.from({ length: SIZE }, (_, i) => i);

/** Les 16 alignements à vérifier : 7 lignes, 7 colonnes, puis les diagonales ↘ et ↗. */
export const LINES: Line[] = [
  ...range.map((r): Line => ({ id: `L${r + 1}`, kind: 'ligne', cells: range.map((c) => r * SIZE + c) })),
  ...range.map((c): Line => ({ id: `C${c + 1}`, kind: 'colonne', cells: range.map((r) => r * SIZE + c) })),
  { id: '↘', kind: 'diagonale', cells: range.map((i) => i * SIZE + i) },
  { id: '↗', kind: 'diagonale', cells: range.map((i) => (SIZE - 1 - i) * SIZE + i) },
];

export type LineStatus = 'encours' | 'juste' | 'faux';

export function lineSum(board: Board, line: Line): number {
  return line.cells.reduce((sum, cell) => sum + board[cell], 0);
}

/** « faux » : ligne pleine qui ne fait pas 175, ou total déjà atteint alors qu'il reste des cases vides. */
export function lineStatus(board: Board, line: Line): LineStatus {
  const sum = lineSum(board, line);
  if (line.cells.every((cell) => board[cell] !== 0)) return sum === TARGET ? 'juste' : 'faux';
  return sum >= TARGET ? 'faux' : 'encours';
}

export const isFull = (board: Board) => board.every((n) => n !== 0);

/** N'importe quel carré magique est accepté, pas seulement celui prévu par l'appli. */
export function isMagic(board: Board): boolean {
  return board.length === CELLS
    && new Set(board).size === CELLS
    && board.every((n) => Number.isInteger(n) && n >= 1 && n <= CELLS)
    && LINES.every((line) => lineSum(board, line) === TARGET);
}

/**
 * Carré magique au hasard. On superpose deux grilles où chaque valeur de 0 à 6 apparaît une fois
 * par ligne, colonne et diagonale : l'une donne les « septaines », l'autre les unités.
 * Avec `oneOnTop`, le 1 tombe dans la case du haut, au milieu.
 */
export function randomMagicSquare(rng: Rng, oneOnTop = false): Board {
  // Pas de 0, 1 ni 6 : les colonnes ou les diagonales répéteraient alors la même valeur
  const [stepA, stepB] = rng.shuffle([2, 3, 4, 5]);
  const digits = () => {
    const d = rng.shuffle(range);
    if (oneOnTop) {
      const zero = d.indexOf(0);
      [d[TOP_MIDDLE], d[zero]] = [d[zero], d[TOP_MIDDLE]];
    }
    return d;
  };
  const high = digits();
  const low = digits();
  return Array.from({ length: CELLS }, (_, cell) => {
    const r = Math.floor(cell / SIZE);
    const c = cell % SIZE;
    return SIZE * high[(stepA * r + c) % SIZE] + low[(stepB * r + c) % SIZE] + 1;
  });
}

export type Puzzle = {
  /** Nombres donnés au départ (0 = à trouver) */
  givens: Board;
  /** Une solution ; la seule possible, sauf au niveau Diable */
  solution: Board;
  /** Les indices n'ont de sens que si la solution est unique */
  unique: boolean;
};

export type State = {
  puzzle: Puzzle;
  board: Board;
  /** Cases non modifiables : données au départ ou révélées par un indice */
  locked: boolean[];
  hints: number;
  /** Grilles précédentes, pour « Annuler » */
  history: Board[];
  over: null | 'gagne' | 'abandon';
};

export type Move =
  | { type: 'poser'; cell: number; n: number }
  | { type: 'effacer'; cell: number }
  | { type: 'annuler' }
  | { type: 'indice'; cell: number }
  | { type: 'abandonner' };

export function initialState(puzzle: Puzzle): State {
  return { puzzle, board: [...puzzle.givens], locked: puzzle.givens.map((n) => n !== 0), hints: 0, history: [], over: null };
}

export function isLegal(s: State, m: Move): boolean {
  if (s.over) return false;
  switch (m.type) {
    case 'poser': {
      if (!(m.cell in s.board) || s.locked[m.cell]) return false;
      if (!Number.isInteger(m.n) || m.n < 1 || m.n > CELLS || s.board[m.cell] === m.n) return false;
      const from = s.board.indexOf(m.n);
      return from === -1 || !s.locked[from];
    }
    case 'effacer': return m.cell in s.board && !s.locked[m.cell] && s.board[m.cell] !== 0;
    case 'annuler': return s.history.length > 0;
    case 'indice': return s.puzzle.unique && m.cell in s.board && !s.locked[m.cell];
    case 'abandonner': return true;
  }
}

/** Joue un coup ; un coup interdit ne change rien. */
export function play(s: State, m: Move): State {
  if (!isLegal(s, m)) return s;
  if (m.type === 'abandonner') return { ...s, over: 'abandon' };
  if (m.type === 'annuler') return { ...s, board: s.history[s.history.length - 1], history: s.history.slice(0, -1) };

  const board = [...s.board];
  if (m.type === 'effacer') {
    board[m.cell] = 0;
    return { ...s, board, history: [...s.history, s.board] };
  }

  const n = m.type === 'indice' ? s.puzzle.solution[m.cell] : m.n;
  const from = board.indexOf(n);
  if (m.type === 'indice') {
    if (from !== -1) board[from] = 0;
    board[m.cell] = n;
    const locked = [...s.locked];
    locked[m.cell] = true;
    // Un indice ne s'annule pas : on repart d'un historique vide
    return { ...s, board, locked, hints: s.hints + 1, history: [], over: isMagic(board) ? 'gagne' : null };
  }
  // Nombre déjà posé ailleurs : les deux cases échangent leur contenu
  if (from !== -1) board[from] = board[m.cell];
  board[m.cell] = n;
  return { ...s, board, history: [...s.history, s.board], over: isMagic(board) ? 'gagne' : null };
}
