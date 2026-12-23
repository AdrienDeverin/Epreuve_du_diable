// Gradation : duel en 7 manches. Chacun a 7 cubes numérotés de 1 à 7.
// La teinte d'un cube est visible : clair (1 à 3), moyen (4), foncé (5 à 7).
// Le premier joueur pose un cube caché, l'autre voit sa teinte puis répond.
// Le plus grand gagne la manche, sauf le 1 qui bat le 7. Le premier joueur alterne.
// Match en 2 parties gagnantes.

export const CUBES = [1, 2, 3, 4, 5, 6, 7];
export type Shade = 'clair' | 'moyen' | 'fonce';
export const shadeOf = (v: number): Shade => (v <= 3 ? 'clair' : v === 4 ? 'moyen' : 'fonce');
export const SHADE_LABEL: Record<Shade, string> = { clair: 'clair (1 à 3)', moyen: 'moyen (4)', fonce: 'foncé (5 à 7)' };

export type State = {
  hands: [number[], number[]];
  round: number; // 1 à 7
  game: number; // partie en cours
  wins: [number, number]; // manches gagnées dans la partie
  games: [number, number]; // parties gagnées
  first: 0 | 1; // qui pose en premier cette manche
  pending: number | null; // cube posé par le premier joueur
  history: { cubes: [number, number]; winner: 0 | 1 | null }[];
};

export function initialState(): State {
  return { hands: [[...CUBES], [...CUBES]], round: 1, game: 1, wins: [0, 0], games: [0, 0], first: 0, pending: null, history: [] };
}

export function duel(a: number, b: number): 0 | 1 | null {
  if (a === b) return null;
  if (a === 1 && b === 7) return 0;
  if (a === 7 && b === 1) return 1;
  return a > b ? 0 : 1;
}

/** Qui doit jouer maintenant (0 ou 1). */
export const toPlay = (s: State): 0 | 1 => (s.pending === null ? s.first : ((1 - s.first) as 0 | 1));

export const gameOver = (s: State) => s.round > CUBES.length;
export const matchOver = (s: State) => s.games[0] >= 2 || s.games[1] >= 2;

export function playCube(s: State, cube: number): State {
  const p = toPlay(s);
  if (!s.hands[p].includes(cube)) throw new Error('Cube déjà joué');
  const hands: [number[], number[]] = [[...s.hands[0]], [...s.hands[1]]];
  hands[p] = hands[p].filter((c) => c !== cube);
  if (s.pending === null) return { ...s, hands, pending: cube };
  const cubes: [number, number] = s.first === 0 ? [s.pending, cube] : [cube, s.pending];
  const winner = duel(cubes[0], cubes[1]);
  const wins: [number, number] = [...s.wins];
  if (winner !== null) wins[winner]++;
  const next: State = { ...s, hands, wins, pending: null, round: s.round + 1, first: (1 - s.first) as 0 | 1, history: [...s.history, { cubes, winner }] };
  if (!gameOver(next)) return next;
  const games: [number, number] = [...s.games];
  if (wins[0] !== wins[1]) games[wins[0] > wins[1] ? 0 : 1]++;
  return { ...next, games };
}

/** Partie suivante du match. */
export function nextGame(s: State): State {
  return { ...s, hands: [[...CUBES], [...CUBES]], round: 1, game: s.game + 1, wins: [0, 0], first: (s.game % 2) as 0 | 1, pending: null, history: [] };
}
