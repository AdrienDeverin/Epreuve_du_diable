// Campagne « 7 jours » : 8 candidats, une épreuve par jour, des pièces, et la prison le soir.
// Du jour 1 au jour 6, les deux moins riches s'affrontent en prison et le perdant est éliminé.
// Le jour 7, les deux derniers candidats jouent la finale.
// Seules les parties du joueur sont vraiment jouées ; les résultats des autres candidats sont tirés au sort.
import { createRng, type Rng } from '../core/rng';
import type { Difficulty, GameResult, GameSettings } from '../core/types';

export const DAYS = 7;
export const START_COINS = 5;
export const GAINS: Record<GameResult, number> = { victoire: 3, egalite: 1, defaite: -1 };
/** Prime du candidat qui survit à la prison. */
export const PRISON_REWARD = 2;
/** Prime d'un puzzle bonus réussi. */
export const PUZZLE_REWARD = 1;

/** Épreuves des jours 1 à 6 (chacune une fois, dans un ordre tiré au sort). */
export const MAIN_GAMES = ['hitstay', 'enchere', 'equation', 'unique', 'wallgo', 'pelouse'];
/** Duels de prison. */
export const PRISON_GAMES = ['gomoku', 'gradation', 'baghchal'];
/** Duel du jour 7. */
export const FINAL_GAMES = ['feu', 'hexagone', 'moulin'];
/**
 * Puzzles solo proposés en bonus avant l'épreuve du jour. Vide tant qu'aucun puzzle n'existe :
 * pour en brancher un, ajouter ici son identifiant du registre (il doit avoir un mode « solo »).
 */
export const PUZZLE_GAMES: string[] = [];

const RIVALS = ['Ambre', 'Basile', 'Célia', 'Dario', 'Elsa', 'Félix', 'Gaspard'];
/** Chances de victoire des autres candidats, selon la difficulté. */
const BONUS: Record<Difficulty, number> = { facile: -0.1, normal: 0, diable: 0.1 };
const DRAW_CHANCE = 0.1;

export type Candidate = {
  name: string;
  human: boolean;
  coins: number;
  /** Probabilité de gagner une épreuve (inutilisée pour le joueur) */
  strength: number;
  /** Jour de l'élimination */
  outDay?: number;
};

/**
 * epreuve : le jeu du jour (ou la finale) reste à jouer ; prison : le joueur doit jouer son duel ;
 * nuit : la journée est finie ; fin : la campagne est finie.
 */
export type Phase = 'epreuve' | 'prison' | 'nuit' | 'fin';
export type MatchKind = 'epreuve' | 'prison' | 'puzzle';

export type DayLog = {
  day: number;
  /** Résultat du joueur à l'épreuve */
  result: GameResult;
  /** Pièces gagnées ou perdues à l'épreuve, par candidat (0 pour les éliminés) */
  gains: number[];
  /** Les deux candidats envoyés en prison (absent en finale) */
  duel?: [number, number];
  /** Candidat éliminé */
  out?: number;
};

export type Campaign = {
  version: 1;
  seed: number;
  difficulty: Difficulty;
  day: number;
  phase: Phase;
  /** Le joueur est toujours le candidat 0 */
  candidates: Candidate[];
  /** Programme fixé au départ : une épreuve par jour, puis la finale */
  schedule: string[];
  prisons: string[];
  days: DayLog[];
  /** Nombre de parties lancées depuis le début : une partie quittée puis reprise a un nouveau numéro */
  started: number;
  /** Dernière partie dont le résultat est enregistré */
  recorded: number;
  /** Dernier jour dont le puzzle bonus a été joué */
  puzzleDay: number;
  /** Le dernier duel s'est fini sur une égalité parfaite : il faut le rejouer */
  replay: boolean;
};

/** Une partie de la campagne ; `n` l'identifie pour n'enregistrer son résultat qu'une fois. */
export type Match = { n: number; kind: MatchKind; gameId: string; settings: GameSettings };

const clampChance = (p: number) => Math.max(0.05, Math.min(0.85, p));

export function newCampaign(seed: number, difficulty: Difficulty): Campaign {
  const rng = createRng(seed);
  const rivals = RIVALS.map((name) => ({
    name, human: false, coins: START_COINS, strength: clampChance(rng.int(30, 60) / 100 + BONUS[difficulty]),
  }));
  const prisons: string[] = [];
  while (prisons.length < DAYS - 1) prisons.push(...rng.shuffle(PRISON_GAMES));
  return {
    version: 1,
    seed,
    difficulty,
    day: 1,
    phase: 'epreuve',
    candidates: [{ name: 'Toi', human: true, coins: START_COINS, strength: 0 }, ...rivals],
    schedule: [...rng.shuffle(MAIN_GAMES), rng.pick(FINAL_GAMES)],
    prisons: prisons.slice(0, DAYS - 1),
    days: [],
    started: 0,
    recorded: 0,
    puzzleDay: 0,
    replay: false,
  };
}

/** Hasard propre à une journée : ne dépend pas de ce qui a été joué avant. */
const dayRng = (c: Campaign, salt: number): Rng => createRng(c.seed * 1000 + c.day * 10 + salt);

/** Indices des candidats encore en jeu, du plus riche au moins riche. À égalité, le joueur passe devant. */
export function standings(c: Campaign): number[] {
  return c.candidates
    .map((_, i) => i)
    .filter((i) => c.candidates[i].outDay === undefined)
    .sort((a, b) => c.candidates[b].coins - c.candidates[a].coins || a - b);
}

export const today = (c: Campaign): DayLog | undefined => c.days.find((d) => d.day === c.day);
export const isFinal = (c: Campaign) => c.day === DAYS;
export const isWon = (c: Campaign) => c.phase === 'fin' && c.candidates[0].outDay === undefined;

/** Place finale du joueur : 1 s'il a gagné, sinon le rang où il a été éliminé. */
export const finalRank = (c: Campaign) => standings(c).length + (c.candidates[0].outDay === undefined ? 0 : 1);

/** Adversaire du joueur en prison ou en finale. */
export function opponent(c: Campaign): number | null {
  if (c.phase === 'prison') return today(c)!.duel!.find((i) => i !== 0)!;
  if (c.phase === 'epreuve' && isFinal(c)) return standings(c).find((i) => i !== 0)!;
  return null;
}

/** Puzzle bonus du jour, s'il y en a un et s'il n'a pas encore été joué. */
export function puzzleOfDay(c: Campaign, pool: string[] = PUZZLE_GAMES): string | null {
  if (c.phase !== 'epreuve' || c.puzzleDay >= c.day || pool.length === 0) return null;
  return pool[(c.seed + c.day) % pool.length];
}

/** Lance la partie attendue (ou le puzzle bonus). La campagne renvoyée doit être sauvegardée aussitôt. */
export function startMatch(c: Campaign, puzzle = false, pool: string[] = PUZZLE_GAMES): { campaign: Campaign; match: Match } | null {
  let gameId: string | null = null;
  if (puzzle) gameId = puzzleOfDay(c, pool);
  else if (c.phase === 'epreuve') gameId = c.schedule[c.day - 1];
  else if (c.phase === 'prison') gameId = c.prisons[c.day - 1];
  if (!gameId) return null;
  const n = c.started + 1;
  return {
    campaign: { ...c, started: n },
    match: {
      n,
      kind: puzzle ? 'puzzle' : (c.phase as 'epreuve' | 'prison'),
      gameId,
      settings: {
        mode: puzzle ? 'solo' : 'ia',
        difficulty: c.difficulty,
        seed: createRng(c.seed * 1000 + 500 + n).int(100000, 999999),
      },
    },
  };
}

const addCoins = (list: Candidate[], gains: number[]) =>
  list.map((p, i) => ({ ...p, coins: Math.max(0, p.coins + gains[i]) }));

/** Enregistre le résultat d'une partie. Sans effet si elle est déjà enregistrée ou n'est plus la partie en cours. */
export function recordResult(c: Campaign, m: Match, result: GameResult): Campaign {
  if (m.n <= c.recorded || m.n !== c.started) return c;
  const next = { ...c, recorded: m.n, replay: false };
  if (m.kind === 'puzzle') {
    const reward = result === 'victoire' ? PUZZLE_REWARD : 0;
    return { ...next, puzzleDay: c.day, candidates: addCoins(c.candidates, c.candidates.map((_, i) => (i === 0 ? reward : 0))) };
  }
  if (m.kind !== c.phase) return c;
  if (c.phase === 'prison') return endDuel(next, today(c)!.duel!, result);
  return isFinal(c) ? endFinal(next, result) : endMainGame(next, result);
}

/** En duel, une égalité profite au plus riche ; à pièces égales, on rejoue (null). */
function playerWinsDuel(c: Campaign, rival: number, result: GameResult): boolean | null {
  if (result !== 'egalite') return result === 'victoire';
  const diff = c.candidates[0].coins - c.candidates[rival].coins;
  return diff === 0 ? null : diff > 0;
}

function endFinal(c: Campaign, result: GameResult): Campaign {
  const rival = opponent(c)!;
  const won = playerWinsDuel(c, rival, result);
  if (won === null) return { ...c, replay: true };
  const out = won ? rival : 0;
  return {
    ...c,
    phase: 'fin',
    candidates: c.candidates.map((p, i) => (i === out ? { ...p, outDay: c.day } : p)),
    days: [...c.days, { day: c.day, result, gains: c.candidates.map(() => 0), out }],
  };
}

function endMainGame(c: Campaign, result: GameResult): Campaign {
  const rng = dayRng(c, 1);
  const gains = c.candidates.map((p, i) => {
    const roll = rng.next(); // tiré même pour les éliminés : la journée reste reproductible
    if (p.outDay !== undefined) return 0;
    const r: GameResult = i === 0 ? result : roll < p.strength ? 'victoire' : roll < p.strength + DRAW_CHANCE ? 'egalite' : 'defaite';
    return Math.max(-p.coins, GAINS[r]); // on ne descend pas sous 0
  });
  const paid: Campaign = { ...c, candidates: addCoins(c.candidates, gains) };
  const order = standings(paid);
  const duel: [number, number] = [order[order.length - 2], order[order.length - 1]];
  const after: Campaign = { ...paid, days: [...c.days, { day: c.day, result, gains, duel }] };
  if (duel.includes(0)) return { ...after, phase: 'prison' };

  // Duel entre deux autres candidats : tiré au sort selon leur force
  const [a, b] = duel;
  const sa = c.candidates[a].strength, sb = c.candidates[b].strength;
  const loser = dayRng(c, 2).chance(sa / (sa + sb)) ? b : a;
  return leavePrison(after, duel, loser);
}

function endDuel(c: Campaign, duel: [number, number], result: GameResult): Campaign {
  const rival = duel.find((i) => i !== 0)!;
  const won = playerWinsDuel(c, rival, result);
  if (won === null) return { ...c, replay: true };
  return leavePrison(c, duel, won ? rival : 0);
}

function leavePrison(c: Campaign, duel: [number, number], loser: number): Campaign {
  return {
    ...c,
    phase: loser === 0 ? 'fin' : 'nuit',
    candidates: c.candidates.map((p, i) =>
      i === loser ? { ...p, outDay: c.day } : duel.includes(i) ? { ...p, coins: p.coins + PRISON_REWARD } : p),
    days: c.days.map((d) => (d.day === c.day ? { ...d, out: loser } : d)),
  };
}

export function nextDay(c: Campaign): Campaign {
  return c.phase === 'nuit' ? { ...c, day: c.day + 1, phase: 'epreuve' } : c;
}
