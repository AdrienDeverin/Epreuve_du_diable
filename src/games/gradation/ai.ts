// IA de Gradation : quand elle répond, elle déduit les valeurs possibles d'après la teinte
// et joue le plus petit cube qui gagne le plus souvent. Quand elle commence, elle varie.
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { duel, shadeOf, toPlay, type State } from './rules';

export function aiCube(s: State, difficulty: Difficulty, rng: Rng): number {
  const me = toPlay(s), foe = (1 - me) as 0 | 1;
  const mine = s.hands[me];
  if (difficulty === 'facile') return rng.pick(mine);

  if (s.pending !== null) {
    // Réponse : l'adversaire a posé un cube de teinte connue
    const shade = shadeOf(s.pending);
    const options = s.hands[foe].concat(s.pending).filter((v) => shadeOf(v) === shade);
    const score = (c: number) => {
      let w = 0;
      for (const v of options) { const d = me === 0 ? duel(c, v) : duel(v, c); if (d === me) w++; else if (d === foe) w--; }
      return w / options.length - c * (difficulty === 'diable' ? 0.06 : 0.03); // garder les gros cubes
    };
    let best = mine[0];
    for (const c of mine) if (score(c) > score(best)) best = c;
    if (difficulty === 'normal' && rng.chance(0.15)) return rng.pick(mine);
    return best;
  }
  // Ouverture : en avance, on joue petit ; en retard, on joue fort ; avec un peu de hasard
  const diff = s.wins[me] - s.wins[foe];
  const sorted = [...mine].sort((a, b) => a - b);
  if (rng.chance(difficulty === 'diable' ? 0.25 : 0.4)) return rng.pick(mine);
  if (diff > 0) return sorted[0];
  if (diff < 0) return sorted[sorted.length - 1];
  return sorted[Math.floor(sorted.length / 2)];
}
