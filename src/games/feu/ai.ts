// IA du Feu tricolore : un « solveur bridé ».
// Elle garde les équations compatibles avec les indices, puis en propose une.
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { allEquations, filterCandidates, niceEquations, score, type Attempt } from './rules';

/** Proposition de l'IA, selon le niveau. */
export function aiGuess(attempts: Attempt[], difficulty: Difficulty, rng: Rng): string {
  // L'IA cherche d'abord parmi les équations « intéressantes » ; si le secret
  // du joueur n'en fait pas partie (ex. 6895×0=0), elle élargit à toutes.
  const nice = niceEquations();
  let all = nice;
  let candidates = filterCandidates(nice, attempts);
  if (candidates.length === 0) {
    all = allEquations();
    candidates = filterCandidates(all, attempts);
  }
  if (candidates.length === 0) return rng.pick(nice);

  if (difficulty === 'facile') {
    // Une fois sur trois, elle « oublie » les indices et tente n'importe quoi.
    return rng.chance(0.35) ? rng.pick(all) : rng.pick(candidates);
  }
  if (difficulty === 'normal' || candidates.length <= 2) return rng.pick(candidates);

  // Diable : parmi quelques candidates, choisit celle qui sépare le mieux les possibilités.
  const sample = rng.shuffle(candidates).slice(0, 150);
  const tries = rng.shuffle(candidates).slice(0, 25);
  let best = tries[0];
  let bestScore = Infinity;
  for (const t of tries) {
    const groups = new Map<string, number>();
    for (const s of sample) {
      const k = score(t, s).join();
      groups.set(k, (groups.get(k) ?? 0) + 1);
    }
    // Somme des carrés des tailles de groupes : plus c'est petit, plus l'indice est informatif.
    let sq = 0;
    for (const n of groups.values()) sq += n * n;
    if (sq < bestScore) {
      bestScore = sq;
      best = t;
    }
  }
  return best;
}
