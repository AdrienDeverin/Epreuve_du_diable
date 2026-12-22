// Plus petit nombre unique : chaque manche, tout le monde pose une carte de 1 à 8
// en secret. Le plus petit nombre posé par une seule personne gagne la manche.

export const CARDS = [1, 2, 3, 4, 5, 6, 7, 8];
export const ROUNDS = 16;

export type PlayerState = { name: string; hand: number[]; wins: number; isHuman: boolean };

export type State = {
  players: PlayerState[];
  round: number; // manche en cours, de 1 à ROUNDS
  history: { cards: number[]; winner: number | null }[];
};

export function initialState(names: string[], humanIndex = 0): State {
  return {
    players: names.map((name, i) => ({ name, hand: [...CARDS], wins: 0, isHuman: i === humanIndex })),
    round: 1,
    history: [],
  };
}

/** Indice du gagnant de la manche, ou null si aucun nombre n'est unique. */
export function roundWinner(cards: number[]): number | null {
  const counts = new Map<number, number>();
  for (const c of cards) counts.set(c, (counts.get(c) ?? 0) + 1);
  let best: number | null = null;
  cards.forEach((c, i) => {
    if (counts.get(c) === 1 && (best === null || c < cards[best])) best = i;
  });
  return best;
}

/** Joue une manche : cards[i] est la carte du joueur i. */
export function playRound(s: State, cards: number[]): State {
  cards.forEach((c, i) => {
    if (!s.players[i].hand.includes(c)) throw new Error(`${s.players[i].name} n'a pas la carte ${c}`);
  });
  const winner = roundWinner(cards);
  const players = s.players.map((p, i) => {
    let hand = p.hand.filter((c) => c !== cards[i]);
    if (hand.length === 0) hand = [...CARDS]; // main vide : on récupère toutes ses cartes
    return { ...p, hand, wins: p.wins + (winner === i ? 1 : 0) };
  });
  return { players, round: s.round + 1, history: [...s.history, { cards, winner }] };
}

export const isOver = (s: State) => s.round > ROUNDS;

/** Classement final : du plus de victoires au moins. Le dernier est éliminé. */
export function ranking(s: State): PlayerState[] {
  return [...s.players].sort((a, b) => b.wins - a.wins);
}

/** Joueurs éliminés (ex aequo à la dernière place). */
export function eliminated(s: State): PlayerState[] {
  const min = Math.min(...s.players.map((p) => p.wins));
  return s.players.filter((p) => p.wins === min);
}
