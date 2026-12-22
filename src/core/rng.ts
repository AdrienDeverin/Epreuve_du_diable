// Hasard reproductible : la même graine (seed) donne toujours la même partie.
// Indispensable pour rejouer un bug à partir d'un rapport.

export type Rng = {
  /** Nombre réel dans [0, 1[ */
  next(): number;
  /** Entier dans [min, max] (bornes incluses) */
  int(min: number, max: number): number;
  /** Élément au hasard d'un tableau non vide */
  pick<T>(items: readonly T[]): T;
  /** Copie mélangée d'un tableau */
  shuffle<T>(items: readonly T[]): T[];
  /** Vrai avec la probabilité p */
  chance(p: number): boolean;
};

/** Générateur mulberry32 : rapide, simple, suffisant pour des jeux. */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  return {
    next,
    int,
    pick: (items) => items[Math.floor(next() * items.length)],
    shuffle: (items) => {
      const out = [...items];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    chance: (p) => next() < p,
  };
}

/** Nouvelle graine à 6 chiffres, facile à recopier dans un rapport. */
export function newSeed(): number {
  return 100000 + Math.floor(Math.random() * 900000);
}
