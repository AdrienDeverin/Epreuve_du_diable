// Bots du Plus petit nombre unique : chacun a une « personnalité ».
// Les mains de tous les joueurs sont visibles, les bots s'en servent.
import type { Rng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import type { State } from './rules';

export type Profile = 'prudent' | 'agressif' | 'imprevisible' | 'calculateur';

export const PROFILES: Record<Profile, string> = {
  prudent: 'Prudent',
  agressif: 'Agressif',
  imprevisible: 'Imprévisible',
  calculateur: 'Calculateur',
};

/** Profils des bots selon le niveau de difficulté. */
export function profilesFor(difficulty: Difficulty, count: number, rng: Rng): Profile[] {
  const pool: Profile[] =
    difficulty === 'facile' ? ['imprevisible', 'prudent', 'agressif'] :
    difficulty === 'normal' ? ['prudent', 'agressif', 'calculateur', 'imprevisible'] :
    ['calculateur', 'calculateur', 'agressif', 'prudent'];
  return Array.from({ length: count }, (_, i) => pool[(i + rng.int(0, pool.length - 1)) % pool.length]);
}

function weighted(cards: number[], weight: (c: number) => number, rng: Rng): number {
  const ws = cards.map((c) => Math.max(0.0001, weight(c)));
  let r = rng.next() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cards.length; i++) {
    r -= ws[i];
    if (r <= 0) return cards[i];
  }
  return cards[cards.length - 1];
}

/** Carte choisie par le bot n° me. */
export function botCard(s: State, me: number, profile: Profile, rng: Rng): number {
  const hand = s.players[me].hand;
  switch (profile) {
    case 'imprevisible':
      return rng.pick(hand);
    case 'agressif':
      // Aime les petites cartes
      return weighted(hand, (c) => 1 / (c * c), rng);
    case 'prudent':
      // Préfère les cartes moyennes, que les autres jouent moins
      return weighted(hand, (c) => (c >= 3 && c <= 6 ? 3 : 1), rng);
    case 'calculateur': {
      // Estime, pour chaque carte, la chance que personne d'autre ne la joue.
      // Chaque adversaire joue chacune de ses cartes avec une probabilité 1/taille de sa main.
      const others = s.players.filter((_, i) => i !== me);
      const value = (c: number) => {
        let alone = 1;
        for (const o of others) if (o.hand.includes(c)) alone *= 1 - 1 / o.hand.length;
        // Probabilité qu'aucun adversaire ne pose une carte unique plus petite (approximation)
        let noSmaller = 1;
        for (let d = 1; d < c; d++) {
          const holders = others.filter((o) => o.hand.includes(d)).length;
          if (holders === 1) noSmaller *= 0.5;
        }
        // Garder les petites cartes pour plus tard coûte un peu : légère préférence pour les petites
        return alone * noSmaller * (1 + (8 - c) * 0.03);
      };
      return weighted(hand, (c) => value(c) ** 3, rng);
    }
  }
}
