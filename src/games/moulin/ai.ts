// IA du moulin : recherche minimax, plus profonde selon le niveau.
import { bestMove } from '../../ai/minimax';
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { moulinGame, type Move, type State } from './rules';

const LEVEL: Record<Difficulty, { depth: number; blunder: number }> = {
  facile: { depth: 1, blunder: 0.35 },
  normal: { depth: 3, blunder: 0.05 },
  diable: { depth: 4, blunder: 0 },
};

export function aiMove(s: State, difficulty: Difficulty, rng: Rng): Move {
  return bestMove(moulinGame, s, { ...LEVEL[difficulty], rng });
}
