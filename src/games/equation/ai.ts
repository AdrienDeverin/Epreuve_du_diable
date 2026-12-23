// Bots de l'Équation Haut-Bas : ils testent toutes les équations possibles,
// misent selon leur distance à 1 ou 20, et visent le côté le plus favorable.
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { best, TARGET, type Declare, type State } from './rules';

function closeness(s: State) {
  const p = s.players[s.turn];
  const h = best(p.numbers, p.ops, TARGET.haut);
  const b = best(p.numbers, p.ops, TARGET.bas);
  return { h, b, dh: h ? Math.abs(h.value - 20) : 99, db: b ? Math.abs(b.value - 1) : 99 };
}

export function botBet(s: State, difficulty: Difficulty, rng: Rng): number {
  if (difficulty === 'facile') return rng.int(0, 2);
  const { dh, db } = closeness(s);
  const d = Math.min(dh, db);
  let b = d < 0.5 ? 3 : d < 1.5 ? 2 : d < 4 ? 1 : 0;
  if (difficulty === 'normal' && rng.chance(0.25)) b = Math.max(0, b + rng.int(-1, 1));
  if (difficulty === 'diable' && b === 0 && rng.chance(0.15)) b = 2; // petit bluff
  return Math.min(b, s.players[s.turn].chips);
}

export function botDeclare(s: State, difficulty: Difficulty, rng: Rng): { d: Declare; eqHaut?: string; eqBas?: string } {
  const { h, b, dh, db } = closeness(s);
  if (difficulty === 'diable' && dh < 0.01 && db < 0.01) return { d: 'deux', eqHaut: h!.eq, eqBas: b!.eq };
  let side: 'haut' | 'bas' = dh <= db ? 'haut' : 'bas';
  if (difficulty === 'facile' && rng.chance(0.35)) side = side === 'haut' ? 'bas' : 'haut';
  return side === 'haut' ? { d: 'haut', eqHaut: h?.eq } : { d: 'bas', eqBas: b?.eq };
}
