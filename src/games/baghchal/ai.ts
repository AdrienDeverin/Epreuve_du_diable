// IA de Bagh-Chal : recherche minimax, comme le moulin.
import { bestMove } from '../../ai/minimax';
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { baghChalGame, type Move, type State } from './rules';

const LEVEL: Record<Difficulty, { depth: number; blunder: number }> = {
  facile: { depth: 1, blunder: 0.3 },
  normal: { depth: 2, blunder: 0.05 },
  diable: { depth: 4, blunder: 0 },
};

export function aiMove(s: State, difficulty: Difficulty, rng: Rng): Move {
  return bestMove(baghChalGame, s, { ...LEVEL[difficulty], rng });
}
