export type Difficulty = 'facile' | 'normal' | 'diable';

export const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 'facile', label: 'Facile' },
  { id: 'normal', label: 'Normal' },
  { id: 'diable', label: 'Diable' },
];

export type Mode = 'solo' | 'ia' | 'duo';

/** Issue d'une partie pour le joueur. */
export type GameResult = 'victoire' | 'egalite' | 'defaite';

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
  /** ai : ce mode se joue contre l'ordinateur (on propose alors la difficulté) */
  modes: { id: Mode; label: string; ai?: boolean }[];
  rules: string[];
  /** Courte vidéo explicative (voix off + musique), dans static/videos/ */
  video?: string;
};
