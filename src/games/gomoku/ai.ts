// IA du Gomoku à l'aveugle : elle joue avec ce dont elle se souvient.
// Sa mémoire s'efface un peu à chaque tour (sauf au niveau Diable), et au niveau Facile
// elle peut même confondre ses pierres avec les tiennes.
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { DIRS, fives, idx, inside, N, type Owner, type State } from './rules';

const MEMORY: Record<Difficulty, { forget: number; confuse: number }> = {
  facile: { forget: 0.05, confuse: 0.35 },
  normal: { forget: 0.015, confuse: 0 },
  diable: { forget: 0, confuse: 0 },
};

export type Memory = Owner[]; // ce que l'IA croit : 0 = ne sait pas / vide

/** Met à jour la mémoire de l'IA : elle a vu le dernier coup, puis oublie un peu. */
export function updateMemory(mem: Memory, s: State, lastCell: number | null, difficulty: Difficulty, rng: Rng): Memory {
  const m = [...mem];
  if (lastCell !== null) m[lastCell] = s.cells[lastCell];
  const { forget, confuse } = MEMORY[difficulty];
  for (let i = 0; i < m.length; i++) {
    if (m[i] !== 0 && rng.chance(forget)) m[i] = rng.chance(confuse) ? (m[i] === 1 ? 2 : 1) : 0;
  }
  return m;
}

function lineScore(count: number, open: number): number {
  if (count >= 5) return 100000;
  if (open === 0) return 0;
  return [0, 2, 20, 200, 2500][count] * (open === 2 ? 3 : 1);
}

/** Intérêt de jouer en (r, c) pour `who`, d'après la mémoire. Les pierres « oubliées » gênent comme des murs. */
function cellValue(mem: Memory, occupied: boolean[], r: number, c: number, who: Owner): number {
  let v = 0;
  for (const [dr, dc] of DIRS) {
    let count = 1, open = 0;
    for (const sgn of [1, -1]) {
      let k = 1;
      while (true) {
        const rr = r + sgn * k * dr, cc = c + sgn * k * dc;
        if (!inside(rr, cc)) break;
        const i = idx(rr, cc);
        if (mem[i] === who) { count++; k++; continue; }
        if (!occupied[i]) open++;
        break;
      }
    }
    v += lineScore(count, open);
  }
  return v;
}

export type AiAction = { type: 'claim'; cells: number[] } | { type: 'place'; cell: number };

export function aiAction(s: State, mem: Memory, me: 1 | 2, difficulty: Difficulty, rng: Rng): AiAction {
  // Annonce si elle croit avoir 5 pierres alignées
  const mine = fives(mem, me);
  if (mine.length) return { type: 'claim', cells: mine[0] };
  const occupied = s.cells.map((v) => v !== 0);
  const foe: Owner = me === 1 ? 2 : 1;
  let best = -1, bests: number[] = [];
  for (let i = 0; i < N * N; i++) {
    if (occupied[i]) continue;
    const r = Math.floor(i / N), c = i % N;
    let v = cellValue(mem, occupied, r, c, me) + 0.9 * cellValue(mem, occupied, r, c, foe);
    v += (N / 2 - Math.abs(r - (N - 1) / 2) - Math.abs(c - (N - 1) / 2)) * 0.5; // léger goût pour le centre
    if (difficulty === 'facile') v *= 0.6 + rng.next() * 0.8;
    if (v > best + 1e-9) { best = v; bests = [i]; } else if (Math.abs(v - best) < 1e-9) bests.push(i);
  }
  return { type: 'place', cell: rng.pick(bests) };
}
