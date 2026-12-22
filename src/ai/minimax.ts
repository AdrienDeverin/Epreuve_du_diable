// Recherche minimax (variante négamax) avec élagage alpha-bêta.
// Utilisable par tout jeu à deux joueurs, à tour de rôle et sans hasard.

import type { Rng } from '../core/rng';

export type TwoPlayerGame<S, M> = {
  /** Coups permis pour le joueur dont c'est le tour */
  moves(state: S): M[];
  /** Nouvel état après le coup (ne modifie pas l'état reçu) */
  play(state: S, move: M): S;
  /** Partie finie ? */
  isOver(state: S): boolean;
  /** Note de l'état du point de vue du joueur dont c'est le tour (grand = bon pour lui) */
  evaluate(state: S): number;
};

export const WIN = 1_000_000;

function negamax<S, M>(g: TwoPlayerGame<S, M>, s: S, depth: number, alpha: number, beta: number): number {
  if (depth === 0 || g.isOver(s)) return g.evaluate(s);
  const ms = g.moves(s);
  if (ms.length === 0) return g.evaluate(s);
  let best = -Infinity;
  for (const m of ms) {
    const v = -negamax(g, g.play(s, m), depth - 1, -beta, -alpha);
    if (v > best) best = v;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

export type SearchOptions = {
  depth: number;
  /** Probabilité de jouer un coup au hasard (pour rendre l'IA battable) */
  blunder?: number;
  rng: Rng;
};

/** Choisit un coup. Parmi les coups ex aequo, tire au sort pour varier les parties. */
export function bestMove<S, M>(g: TwoPlayerGame<S, M>, s: S, opts: SearchOptions): M {
  const ms = g.moves(s);
  if (ms.length === 0) throw new Error('Aucun coup possible');
  if (opts.blunder && opts.rng.chance(opts.blunder)) return opts.rng.pick(ms);
  let best = -Infinity;
  let bests: M[] = [];
  for (const m of opts.rng.shuffle(ms)) {
    const v = -negamax(g, g.play(s, m), opts.depth - 1, -Infinity, Infinity);
    if (v > best) {
      best = v;
      bests = [m];
    } else if (v === best) {
      bests.push(m);
    }
  }
  return opts.rng.pick(bests);
}
