import { createContext } from 'react';
import type { GameResult } from '../core/types';

/** Présent quand la partie fait partie d'une campagne ; null pour une partie libre. */
export const MatchContext = createContext<{ onResult: (r: GameResult) => void; onContinue: () => void } | null>(null);
