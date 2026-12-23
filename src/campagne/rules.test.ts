import { createRng } from '../core/rng';
import { resultFromScores } from '../core/result';
import type { GameResult } from '../core/types';
import { GAMES } from '../games/registry';
import {
  DAYS, FINAL_GAMES, finalRank, isWon, MAIN_GAMES, newCampaign, nextDay, opponent, PRISON_GAMES, PRISON_REWARD,
  PUZZLE_GAMES, puzzleOfDay, recordResult, standings, START_COINS, startMatch, today, type Campaign,
} from './rules';
import { parseCampaign } from './storage';

const IDS = GAMES.map((g) => g.id);
const reload = (c: Campaign) => parseCampaign(JSON.stringify(c), IDS)!;

function playOne(c: Campaign, result: GameResult): Campaign {
  const { campaign, match } = startMatch(c)!;
  return recordResult(campaign, match, result);
}
/** Joue toute la campagne, en rechargeant la sauvegarde à chaque étape. */
function playAll(seed: number, choose: (c: Campaign) => GameResult): Campaign {
  let c = newCampaign(seed, 'normal');
  for (let i = 0; i < 100 && c.phase !== 'fin'; i++) {
    c = reload(c.phase === 'nuit' ? nextDay(c) : playOne(c, choose(c)));
  }
  return c;
}
/** Fixe les pièces de chaque candidat. */
const withCoins = (c: Campaign, coins: number[]): Campaign =>
  ({ ...c, candidates: c.candidates.map((p, i) => ({ ...p, coins: coins[i] ?? p.coins })) });

/** Première campagne où le joueur perd l'épreuve du jour 1 et part en prison. */
function inPrison(): Campaign {
  const start = withCoins(newCampaign(1, 'normal'), [0, 20, 20, 20, 20, 20, 20, 5]);
  const c = playOne(start, 'defaite');
  expect(c.phase).toBe('prison');
  return c;
}
function inFinal(coins: [number, number]): Campaign {
  let c = newCampaign(3, 'normal');
  while (c.day < DAYS) c = c.phase === 'nuit' ? nextDay(c) : playOne(c, 'victoire');
  const rival = opponent(c)!;
  return withCoins(c, c.candidates.map((_, i) => (i === 0 ? coins[0] : i === rival ? coins[1] : 0)));
}

describe('Campagne — programme', () => {
  it('ne cite que des jeux du registre jouables contre l’ordinateur', () => {
    for (const id of [...MAIN_GAMES, ...PRISON_GAMES, ...FINAL_GAMES]) {
      expect(GAMES.find((g) => g.id === id)?.modes.some((m) => m.id === 'ia'), id).toBe(true);
    }
    for (const id of PUZZLE_GAMES) expect(GAMES.find((g) => g.id === id)?.modes.some((m) => m.id === 'solo'), id).toBe(true);
  });
  it('prévoit 6 épreuves différentes, une finale et un duel de prison par soir', () => {
    const c = newCampaign(42, 'normal');
    expect(new Set(c.schedule.slice(0, 6)).size).toBe(6);
    expect(FINAL_GAMES).toContain(c.schedule[6]);
    expect(c.prisons).toHaveLength(6);
    expect(c.candidates).toHaveLength(8);
  });
  it('est reproductible', () => {
    expect(newCampaign(42, 'diable')).toEqual(newCampaign(42, 'diable'));
    expect(playAll(42, () => 'victoire')).toEqual(playAll(42, () => 'victoire'));
  });
});

describe('Campagne — déroulement', () => {
  it('va du premier au dernier jour : un éliminé par jour, un seul vainqueur', () => {
    const c = playAll(7, () => 'victoire');
    expect(c.day).toBe(DAYS);
    expect(isWon(c)).toBe(true);
    expect(finalRank(c)).toBe(1);
    expect(c.days.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(c.candidates.filter((p) => p.outDay !== undefined).map((p) => p.outDay).sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it('se termine toujours, sans pièces négatives, quels que soient les résultats', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rng = createRng(seed);
      const c = playAll(seed, () => rng.pick(['victoire', 'egalite', 'defaite'] as const));
      expect(c.phase).toBe('fin');
      expect(c.candidates.every((p) => p.coins >= 0)).toBe(true);
      expect(isWon(c)).toBe(standings(c).length === 1 && standings(c)[0] === 0);
    }
  });
  it('perdre l’épreuve et la prison élimine le joueur', () => {
    const c = playOne(inPrison(), 'defaite');
    expect(c.phase).toBe('fin');
    expect(isWon(c)).toBe(false);
    expect(finalRank(c)).toBe(8);
    expect(today(c)!.out).toBe(0);
  });
  it('survivre à la prison élimine l’adversaire et rapporte une prime', () => {
    const before = inPrison();
    const rival = opponent(before)!;
    const c = playOne(before, 'victoire');
    expect(c.phase).toBe('nuit');
    expect(c.candidates[rival].outDay).toBe(1);
    expect(c.candidates[0].coins).toBe(before.candidates[0].coins + PRISON_REWARD);
    expect(nextDay(c)).toMatchObject({ day: 2, phase: 'epreuve' });
  });
  it('envoie en prison les deux moins riches ; à égalité de pièces, le joueur passe devant', () => {
    const c = playOne(newCampaign(11, 'normal'), 'victoire');
    const coins = c.candidates.map((_, i) => START_COINS + today(c)!.gains[i]);
    const poorest = [...coins].sort((a, b) => a - b).slice(0, 2);
    expect(today(c)!.duel!.map((i) => coins[i]).sort((a, b) => a - b)).toEqual(poorest);
    expect(standings(withCoins(newCampaign(1, 'normal'), [5, 5, 5]))[0]).toBe(0);
  });
  it('départage une égalité en finale par les pièces, et fait rejouer à pièces égales', () => {
    expect(isWon(playOne(inFinal([9, 4]), 'egalite'))).toBe(true);
    expect(isWon(playOne(inFinal([4, 9]), 'egalite'))).toBe(false);
    const replay = playOne(inFinal([5, 5]), 'egalite');
    expect(replay).toMatchObject({ phase: 'epreuve', day: DAYS, replay: true });
    expect(isWon(playOne(replay, 'victoire'))).toBe(true);
  });
});

describe('Campagne — parties et sauvegarde', () => {
  it('n’enregistre un résultat qu’une fois', () => {
    const { campaign, match } = startMatch(newCampaign(5, 'normal'))!;
    const once = recordResult(campaign, match, 'victoire');
    expect(recordResult(once, match, 'victoire')).toBe(once);
    const replay = inFinal([5, 5]);
    const s = startMatch(replay)!;
    const tied = recordResult(s.campaign, s.match, 'egalite');
    expect(recordResult(tied, s.match, 'victoire')).toBe(tied);
  });
  it('une partie quittée est à refaire, avec un autre numéro', () => {
    const a = startMatch(newCampaign(5, 'normal'))!;
    const b = startMatch(reload(a.campaign))!;
    expect(b.match.gameId).toBe(a.match.gameId);
    expect(b.match.settings.seed).not.toBe(a.match.settings.seed);
    expect(recordResult(b.campaign, a.match, 'victoire')).toBe(b.campaign);
  });
  it('refuse une sauvegarde abîmée ou qui cite un jeu disparu', () => {
    const text = JSON.stringify(newCampaign(5, 'normal'));
    expect(parseCampaign(text, IDS)).toEqual(newCampaign(5, 'normal'));
    expect(parseCampaign(null, IDS)).toBeNull();
    expect(parseCampaign(text.slice(0, 50), IDS)).toBeNull();
    expect(parseCampaign('{"version":1}', IDS)).toBeNull();
    expect(parseCampaign(text, IDS.filter((id) => id !== 'wallgo'))).toBeNull();
  });
});

describe('Campagne — puzzles bonus', () => {
  it('aucun puzzle proposé tant que la liste est vide', () => {
    expect(puzzleOfDay(newCampaign(5, 'normal'), [])).toBeNull();
    expect(startMatch(newCampaign(5, 'normal'), true, [])).toBeNull();
  });
  it('un puzzle réussi rapporte une pièce, une seule fois par jour, sans remplacer l’épreuve', () => {
    const { campaign, match } = startMatch(newCampaign(5, 'normal'), true, ['balance'])!;
    expect(match).toMatchObject({ kind: 'puzzle', gameId: 'balance', settings: { mode: 'solo' } });
    const c = recordResult(campaign, match, 'victoire');
    expect(c.candidates[0].coins).toBe(START_COINS + 1);
    expect(c.phase).toBe('epreuve');
    expect(puzzleOfDay(c, ['balance'])).toBeNull();
    const day2 = nextDay({ ...playOne(c, 'victoire'), phase: 'nuit' });
    expect(puzzleOfDay(day2, ['balance'])).toBe('balance');
  });
});

it('le résultat d’après les scores distingue victoire, égalité et défaite', () => {
  expect(resultFromScores(5, [4, 3])).toBe('victoire');
  expect(resultFromScores(5, [5, 3])).toBe('egalite');
  expect(resultFromScores(5, [6, 3])).toBe('defaite');
});
