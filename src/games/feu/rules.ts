// Feu tricolore d'équations : deviner une équation cachée de 8 caractères,
// par exemple "12+35=47", avec des indices vert / jaune / rouge.

export const LENGTH = 8;
export const SYMBOLS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+', '-', '*', '/', '='] as const;

export type Color = 'vert' | 'jaune' | 'rouge';

const OPS = ['+', '-', '*', '/'] as const;

function apply(a: number, op: string, b: number): number | null {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b >= 0 ? a - b : null;
    case '*': return a * b;
    case '/': return b !== 0 && a % b === 0 ? a / b : null;
  }
  return null;
}

/** Nombre bien écrit : chiffres seuls, pas de zéro inutile devant. */
function isNumber(s: string): boolean {
  return /^(0|[1-9][0-9]*)$/.test(s);
}

/** Vérifie qu'une proposition est une équation juste, de la forme "a op b = c". */
export function isValidEquation(eq: string): boolean {
  if (eq.length !== LENGTH) return false;
  const m = /^([0-9]+)([+\-*/])([0-9]+)=([0-9]+)$/.exec(eq);
  if (!m) return false;
  const [, a, op, b, c] = m;
  if (!isNumber(a) || !isNumber(b) || !isNumber(c)) return false;
  return apply(Number(a), op, Number(b)) === Number(c);
}

/** Pourquoi une proposition est refusée (texte affiché au joueur), ou null si elle est valide. */
export function whyInvalid(eq: string): string | null {
  if (eq.length !== LENGTH) return `Il faut exactement ${LENGTH} caractères.`;
  if (!/^[0-9]+[+\-*/][0-9]+=[0-9]+$/.test(eq)) return 'Forme attendue : nombre, opération, nombre, =, résultat.';
  if (!isValidEquation(eq)) return "L'équation est fausse (ou un nombre commence par 0).";
  return null;
}

let cache: string[] | null = null;

/** Toutes les équations valides (quelques dizaines de milliers, calculées une fois). */
export function allEquations(): string[] {
  if (cache) return cache;
  const out: string[] = [];
  const range = (len: number): [number, number] => (len === 1 ? [0, 9] : [10 ** (len - 1), 10 ** len - 1]);
  // longueur(a) + longueur(b) + longueur(c) = 6
  for (let la = 1; la <= 4; la++) {
    for (let lb = 1; la + lb <= 5; lb++) {
      const lc = 6 - la - lb;
      const [aMin, aMax] = range(la);
      const [bMin, bMax] = range(lb);
      const [cMin, cMax] = range(lc);
      for (let a = aMin; a <= aMax; a++) {
        for (let b = bMin; b <= bMax; b++) {
          for (const op of OPS) {
            const c = apply(a, op, b);
            if (c !== null && c >= cMin && c <= cMax) out.push(`${a}${op}${b}=${c}`);
          }
        }
      }
    }
  }
  cache = out;
  return out;
}

let niceCache: string[] | null = null;

/**
 * Équations « intéressantes » pour les secrets et les essais de l'IA :
 * pas de 0 dans les opérandes ou le résultat, pas de ×1 ni ÷1.
 * (Sinon des milliers d'équations du type 6895×0=0 noient le tirage.)
 */
export function niceEquations(): string[] {
  if (niceCache) return niceCache;
  niceCache = allEquations().filter((eq) => {
    const [, a, op, b, c] = /^([0-9]+)([+\-*/])([0-9]+)=([0-9]+)$/.exec(eq)!;
    if (a === '0' || b === '0' || c === '0') return false;
    if ((op === '*' || op === '/') && b === '1') return false;
    if (op === '*' && a === '1') return false;
    return true;
  });
  return niceCache;
}

/** Couleurs façon Wordle, en gérant correctement les symboles en double. */
export function score(guess: string, secret: string): Color[] {
  const res: Color[] = Array(LENGTH).fill('rouge');
  const left: Record<string, number> = {};
  for (let i = 0; i < LENGTH; i++) {
    if (guess[i] === secret[i]) res[i] = 'vert';
    else left[secret[i]] = (left[secret[i]] ?? 0) + 1;
  }
  for (let i = 0; i < LENGTH; i++) {
    if (res[i] === 'vert') continue;
    const ch = guess[i];
    if (left[ch]) {
      res[i] = 'jaune';
      left[ch]--;
    }
  }
  return res;
}

export function isSolved(colors: Color[]): boolean {
  return colors.every((c) => c === 'vert');
}

export type Attempt = { guess: string; colors: Color[] };

/** Garde les équations compatibles avec tous les indices reçus. */
export function filterCandidates(candidates: string[], attempts: Attempt[]): string[] {
  return candidates.filter((c) =>
    attempts.every((a) => score(a.guess, c).join() === a.colors.join())
  );
}

/** Meilleure couleur connue pour chaque symbole (pour colorer le clavier). */
export function keyboardColors(attempts: Attempt[]): Record<string, Color> {
  const rank: Record<Color, number> = { rouge: 0, jaune: 1, vert: 2 };
  const out: Record<string, Color> = {};
  for (const a of attempts) {
    a.guess.split('').forEach((ch, i) => {
      const c = a.colors[i];
      if (!out[ch] || rank[c] > rank[out[ch]]) out[ch] = c;
    });
  }
  return out;
}
