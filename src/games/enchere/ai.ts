// Bots de l'Enchère de temps : ils répartissent leur réserve sur les manches restantes,
// parfois en « sacrifiant » une manche pour économiser.
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { ROUNDS, type State } from './rules';

export function botHoldTime(s: State, me: number, difficulty: Difficulty, rng: Rng): number {
  const p = s.players[me];
  const left = ROUNDS - s.round + 1;
  if (p.bank <= 0) return 0;
  const avg = p.bank / left;
  if (left === 1) return p.bank; // dernière manche : tout donner
  if (difficulty === 'facile') return Math.min(p.bank, avg * (0.3 + rng.next() * 1.6));

  // Sacrifice : lâcher tout de suite pour garder du temps
  if (rng.chance(difficulty === 'diable' ? 0.3 : 0.2)) return 300 + rng.next() * 700;

  const leader = Math.max(...s.players.filter((_, i) => i !== me).map((q) => q.tokens));
  const behind = leader - p.tokens;
  let factor = 0.8 + rng.next() * 0.9;
  if (difficulty === 'diable') {
    // Estime ce que les autres ont dépensé : vise un peu au-dessus de leur moyenne restante
    const others = s.players.filter((_, i) => i !== me);
    const theirAvg = others.reduce((a, q) => a + q.bank, 0) / others.length / left;
    factor = Math.min(2.2, (theirAvg * (1.05 + rng.next() * 0.35)) / Math.max(1, avg));
    if (behind >= 2) factor *= 1.3;
  } else if (behind >= 2) factor *= 1.2;
  return Math.min(p.bank, avg * factor);
}
