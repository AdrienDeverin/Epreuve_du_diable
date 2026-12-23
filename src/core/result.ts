import type { GameResult } from './types';

/** Résultat du joueur d'après les scores : seul en tête, à égalité en tête, ou battu. */
export function resultFromScores(mine: number, others: number[]): GameResult {
  const best = Math.max(...others);
  return mine > best ? 'victoire' : mine === best ? 'egalite' : 'defaite';
}

/** Résultat du joueur 1 dans un jeu à deux. */
export function resultFromWinner(winner: 1 | 2 | null): GameResult {
  return winner === null ? 'egalite' : winner === 1 ? 'victoire' : 'defaite';
}
