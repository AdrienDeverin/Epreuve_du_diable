export type Difficulty = 'facile' | 'normal' | 'diable';

export const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 'facile', label: 'Facile' },
  { id: 'normal', label: 'Normal' },
  { id: 'diable', label: 'Diable' },
];

export type Mode = 'solo' | 'ia' | 'duo';

/** Réglages choisis avant une partie. */
export type GameSettings = {
  seed: number;
  mode: Mode;
  difficulty: Difficulty;
};

/** Fiche d'un jeu pour l'accueil. */
export type GameInfo = {
  id: string;
  name: string;
  origin: string;
  pitch: string;
  modes: { id: Mode; label: string }[];
  rules: string[];
};
