// Hit, Stay : un dé à 8 faces fixe la limite de la manche (15 + dé, soit 16 à 23).
// Chacun tire des cartes de 1 à 10 : le plus proche de la limite sans la dépasser gagne le pot.
import type { Rng } from '../../core/rng';

export const START_CHIPS = 20;
export const ROUNDS = 8;
export const MAX_BET = 3;

export type Status = 'actif' | 'stay' | 'bust' | 'out';
export type Player = { name: string; human: boolean; chips: number; cards: number[]; status: Status; bet: number };
export type Phase = 'mise' | 'jeu' | 'fin-manche' | 'fin';

export type State = {
  players: Player[];
  deck: number[];
  limit: number;
  die: number;
  pot: number;
  round: number;
  phase: Phase;
  turn: number; // joueur dont c'est le tour
  winners: number[]; // gagnants de la dernière manche
};

export const total = (p: Player) => p.cards.reduce((a, b) => a + b, 0);

function newDeck(rng: Rng): number[] {
  const d: number[] = [];
  for (let k = 0; k < 4; k++) for (let v = 1; v <= 10; v++) d.push(v);
  return rng.shuffle(d);
}

export function initialState(players: { name: string; human: boolean }[]): State {
  return {
    players: players.map((p) => ({ ...p, chips: START_CHIPS, cards: [], status: 'actif', bet: 0 })),
    deck: [], limit: 0, die: 0, pot: 0, round: 0, phase: 'fin-manche', turn: 0, winners: [],
  };
}

const nextActive = (s: State, from: number, ok: (p: Player) => boolean): number => {
  for (let k = 1; k <= s.players.length; k++) {
    const i = (from + k) % s.players.length;
    if (ok(s.players[i])) return i;
  }
  return -1;
};

/** Nouvelle manche : mise de base de 1, dé, une carte chacun. */
export function startRound(s: State, rng: Rng): State {
  const die = rng.int(1, 8);
  const deck = newDeck(rng);
  let pot = s.pot;
  const players = s.players.map((p) => {
    if (p.status === 'out' || p.chips <= 0) return { ...p, status: 'out' as Status, cards: [], bet: 0 };
    pot += 1;
    return { ...p, chips: p.chips - 1, cards: [deck.pop()!], status: 'actif' as Status, bet: 0 };
  });
  const first = players.findIndex((p) => p.status === 'actif');
  return { ...s, players, deck, die, limit: 15 + die, pot, round: s.round + 1, phase: 'mise', turn: first, winners: [] };
}

/** Mise supplémentaire (0 à 3 jetons) du joueur dont c'est le tour. */
export function placeBet(s: State, amount: number): State {
  const i = s.turn;
  const p = s.players[i];
  const a = Math.max(0, Math.min(amount, MAX_BET, p.chips));
  const players = s.players.map((q, k) => (k === i ? { ...q, chips: q.chips - a, bet: a } : q));
  const after: State = { ...s, players, pot: s.pot + a };
  const next = nextActive(after, i, (q) => q.status === 'actif');
  const firstActive = players.findIndex((q) => q.status === 'actif');
  if (next <= i || next === -1) return { ...after, phase: 'jeu', turn: firstActive };
  return { ...after, turn: next };
}

function afterAction(s: State): State {
  const next = nextActive(s, s.turn, (q) => q.status === 'actif');
  if (next === -1) return resolve(s);
  return { ...s, turn: next };
}

export function hit(s: State): State {
  const deck = [...s.deck];
  const card = deck.pop()!;
  const players = s.players.map((p, k) => {
    if (k !== s.turn) return p;
    const cards = [...p.cards, card];
    const t = cards.reduce((a, b) => a + b, 0);
    return { ...p, cards, status: (t > s.limit ? 'bust' : 'actif') as Status };
  });
  return afterAction({ ...s, deck, players });
}

export function stay(s: State): State {
  const players = s.players.map((p, k) => (k === s.turn ? { ...p, status: 'stay' as Status } : p));
  return afterAction({ ...s, players });
}

/** Fin de manche : le plus proche de la limite gagne le pot (partagé en cas d'égalité). */
function resolve(s: State): State {
  const scored = s.players.map((p, i) => ({ i, t: p.status === 'stay' ? total(p) : -1 }));
  const best = Math.max(...scored.map((x) => x.t));
  let players = s.players;
  let pot = s.pot;
  let winners: number[] = [];
  if (best >= 0) {
    winners = scored.filter((x) => x.t === best).map((x) => x.i);
    const share = Math.floor(pot / winners.length);
    players = players.map((p, i) => (winners.includes(i) ? { ...p, chips: p.chips + share } : p));
    pot -= share * winners.length; // le reste reste dans le pot
  }
  players = players.map((p) => (p.chips <= 0 && p.status !== 'out' ? { ...p, status: 'out' as Status } : p));
  const alive = players.filter((p) => p.chips > 0).length;
  const phase: Phase = s.round >= ROUNDS || alive <= 1 ? 'fin' : 'fin-manche';
  return { ...s, players, pot, winners, phase };
}

/** Probabilité de dépasser la limite en tirant une carte (le paquet restant est connu de tous). */
export function bustChance(s: State, i: number): number {
  const room = s.limit - total(s.players[i]);
  if (s.deck.length === 0) return 1;
  return s.deck.filter((c) => c > room).length / s.deck.length;
}

export function ranking(s: State): Player[] {
  return [...s.players].sort((a, b) => b.chips - a.chips);
}
