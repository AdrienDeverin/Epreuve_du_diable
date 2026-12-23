// Gomoku à l'aveugle : grille de 11×11, toutes les pierres ont la même couleur.
// Il faut se souvenir des siennes et annoncer « Gomoku » sur 5 pierres alignées à soi.
// Annonce juste : victoire. Annonce fausse : défaite immédiate.

export const N = 11;
export type Owner = 0 | 1 | 2;
export type State = { cells: Owner[]; turn: 1 | 2; ply: number; result: Result };
export type Result = null | { winner: 1 | 2 | null; reason: string; line?: number[] };

export const DIRS: [number, number][] = [[1, 0], [0, 1], [1, 1], [1, -1]];
export const idx = (r: number, c: number) => r * N + c;
export const inside = (r: number, c: number) => r >= 0 && r < N && c >= 0 && c < N;

export function initialState(): State {
  return { cells: Array(N * N).fill(0), turn: 1, ply: 0, result: null };
}

export function place(s: State, cell: number): State {
  if (s.result || s.cells[cell] !== 0) throw new Error('Case occupée');
  const cells = [...s.cells];
  cells[cell] = s.turn;
  const ply = s.ply + 1;
  const result: Result = cells.every((v) => v !== 0) ? { winner: null, reason: 'Grille pleine' } : null;
  return { cells, turn: s.turn === 1 ? 2 : 1, ply, result };
}

/** Les 5 cases forment-elles une ligne continue (horizontale, verticale ou diagonale) ? */
export function isLineOfFive(cells: number[]): boolean {
  if (cells.length !== 5 || new Set(cells).size !== 5) return false;
  const pts = cells.map((i) => [Math.floor(i / N), i % N]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const dr = pts[1][0] - pts[0][0];
  const dc = pts[1][1] - pts[0][1];
  if (Math.abs(dr) > 1 || Math.abs(dc) > 1 || (dr === 0 && dc === 0)) return false;
  return pts.every((p, k) => p[0] === pts[0][0] + k * dr && p[1] === pts[0][1] + k * dc);
}

/** Annonce « Gomoku » du joueur dont c'est le tour. */
export function claim(s: State, cells: number[]): State {
  const ok = isLineOfFive(cells) && cells.every((i) => s.cells[i] === s.turn);
  const other = s.turn === 1 ? 2 : 1;
  return {
    ...s,
    result: ok
      ? { winner: s.turn, reason: 'Gomoku annoncé : 5 pierres alignées', line: cells }
      : { winner: other, reason: isLineOfFive(cells) ? 'Annonce fausse : une pierre de la ligne n’était pas à lui' : 'Annonce fausse : pas une ligne de 5' },
  };
}

/** Lignes de 5 d'un joueur (pour les tests et l'IA). */
export function fives(cells: Owner[], who: Owner): number[][] {
  const out: number[][] = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    for (const [dr, dc] of DIRS) {
      const line: number[] = [];
      for (let k = 0; k < 5; k++) {
        const rr = r + k * dr, cc = c + k * dc;
        if (!inside(rr, cc) || cells[idx(rr, cc)] !== who) break;
        line.push(idx(rr, cc));
      }
      if (line.length === 5) out.push(line);
    }
  }
  return out;
}
