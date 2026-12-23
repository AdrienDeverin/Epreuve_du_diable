// Bots de Hit, Stay : ils calculent le risque de dépasser et misent selon leur première carte.
import type { Difficulty } from '../../core/types';
import type { Rng } from '../../core/rng';
import { bustChance, total, type State } from './rules';

const RISK: Record<Difficulty, number> = { facile: 0.6, normal: 0.42, diable: 0.35 };

export function botBet(s: State, difficulty: Difficulty, rng: Rng): number {
  const p = s.players[s.turn];
  const first = p.cards[0];
  if (difficulty === 'facile') return rng.int(0, 2);
  const base = first >= 8 ? 2 : first >= 5 ? 1 : 0;
  return Math.min(p.chips, base + (rng.chance(0.2) ? 1 : 0));
}

export function botHits(s: State, difficulty: Difficulty, rng: Rng): boolean {
  const me = s.turn;
  const t = total(s.players[me]);
  const risk = bustChance(s, me);
  const others = s.players.filter((p, i) => i !== me && p.status === 'stay').map(total);
  const beaten = others.some((o) => o >= t);
  if (difficulty === 'facile') return rng.chance(risk < 0.5 ? 0.75 : 0.3);
  if (beaten && risk < 0.85) return true; // déjà battu : il faut tenter
  if (difficulty === 'diable' && s.limit - t <= 2) return false;
  return risk < RISK[difficulty];
}
