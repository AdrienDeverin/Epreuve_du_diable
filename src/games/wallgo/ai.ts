// IA de Wall Go : minimax peu profond, évalué par le territoire que chacun atteint en premier.
import { bestMove } from '../../ai/minimax';
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { wallGoGame, type Move, type State } from './rules';

const LEVEL: Record<Difficulty, { depth: number; blunder: number }> = {
  facile: { depth: 1, blunder: 0.3 },
  normal: { depth: 1, blunder: 0 },
  diable: { depth: 2, blunder: 0 },
};

export function aiMove(s: State, difficulty: Difficulty, rng: Rng): Move {
  return bestMove(wallGoGame, s, { ...LEVEL[difficulty], rng });
}
