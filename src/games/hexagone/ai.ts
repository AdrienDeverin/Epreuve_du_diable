// IA de l'Hexagone : elle connaît le plateau, mais elle est ralentie
// et peut se tromper, pour simuler un adversaire humain.
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';

const PROFILE: Record<Difficulty, { min: number; max: number; success: number }> = {
  facile: { min: 14, max: 24, success: 0.55 },
  normal: { min: 8, max: 15, success: 0.75 },
  diable: { min: 4, max: 9, success: 0.92 },
};

/** Quand l'IA buzzera (en secondes) et si sa réponse sera juste. */
export function planAiAnswer(difficulty: Difficulty, rng: Rng): { delay: number; correct: boolean } {
  const p = PROFILE[difficulty];
  return { delay: p.min + rng.next() * (p.max - p.min), correct: rng.chance(p.success) };
}
