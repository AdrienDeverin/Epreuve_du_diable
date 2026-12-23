// Équation Haut-Bas : chacun reçoit 4 chiffres (0 à 10) et 3 opérations.
// Il forme une équation avec toutes ses cartes et vise 20 (Haut), 1 (Bas) ou les deux.
// Le plus proche de 20 gagne la moitié du pot, le plus proche de 1 l'autre moitié.
import type { Rng } from '../../core/rng';

export const START_CHIPS = 20;
export const ROUNDS = 6;
export const MAX_BET = 3;
export type Op = '+' | '-' | '*' | '/';
export type Declare = 'haut' | 'bas' | 'deux';
export type Phase = 'mise1' | 'mise2' | 'annonce' | 'fin-manche' | 'fin';

export type Player = {
  name: string; human: boolean; chips: number; out: boolean;
  numbers: number[]; ops: Op[];
  declare?: Declare; eqHaut?: string; eqBas?: string; // équations écrites, ex. "10/2+9*1"
};
export type RoundResult = { haut: number[]; bas: number[]; values: { haut?: number; bas?: number }[] };
export type State = { players: Player[]; pot: number; round: number; phase: Phase; turn: number; last?: RoundResult };

export const TARGET = { haut: 20, bas: 1 } as const;

/** Valeur d'une suite nombre, opération, nombre… avec priorités (× ÷ avant + −). null si division par 0. */
export function evaluate(nums: number[], ops: Op[]): number | null {
  const n = [...nums];
  const o = [...ops];
  for (let i = 0; i < o.length;) {
    if (o[i] === '*' || o[i] === '/') {
      if (o[i] === '/' && n[i + 1] === 0) return null;
      n.splice(i, 2, o[i] === '*' ? n[i] * n[i + 1] : n[i] / n[i + 1]);
      o.splice(i, 1);
    } else i++;
  }
  let v = n[0];
  o.forEach((op, i) => { v = op === '+' ? v + n[i + 1] : v - n[i + 1]; });
  return v;
}

/** Lit une équation écrite (ex. "10/2+9*1") ; vérifie qu'elle utilise exactement les cartes du joueur. */
export function parse(eq: string, p: Pick<Player, 'numbers' | 'ops'>): { value: number } | null {
  const m = eq.match(/\d+|[+\-*/]/g);
  if (!m || m.join('') !== eq) return null;
  const nums: number[] = [], ops: Op[] = [];
  m.forEach((t, i) => (i % 2 === 0 ? nums.push(Number(t)) : ops.push(t as Op)));
  if (m.length % 2 === 0) return null;
  if (m.some((t, i) => (i % 2 === 0) !== /^\d+$/.test(t))) return null;
  const same = (a: (string | number)[], b: (string | number)[]) => [...a].sort().join() === [...b].sort().join();
  if (!same(nums, p.numbers) || !same(ops, p.ops)) return null;
  const v = evaluate(nums, ops);
  return v === null ? null : { value: v };
}

function permutations<T>(a: T[]): T[][] {
  if (a.length <= 1) return [a];
  const out: T[][] = [];
  a.forEach((x, i) => { for (const p of permutations([...a.slice(0, i), ...a.slice(i + 1)])) out.push([x, ...p]); });
  return out;
}

/** Meilleure équation pour une cible (essaie tous les ordres). */
export function best(numbers: number[], ops: Op[], target: number): { eq: string; value: number } | null {
  let res: { eq: string; value: number } | null = null;
  const opSets = ops.length === numbers.length - 1 ? [ops] : combos(ops, numbers.length - 1);
  for (const os of opSets) for (const np of permutations(numbers)) for (const op of permutations(os)) {
    const v = evaluate(np, op);
    if (v === null) continue;
    if (!res || Math.abs(v - target) < Math.abs(res.value - target)) {
      res = { eq: np.map((x, i) => (i < op.length ? `${x}${op[i]}` : `${x}`)).join(''), value: v };
    }
  }
  return res;
}
function combos<T>(a: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (a.length < k) return [];
  const [h, ...t] = a;
  return [...combos(t, k - 1).map((c) => [h, ...c]), ...combos(t, k)];
}

export function initialState(players: { name: string; human: boolean }[]): State {
  return { players: players.map((p) => ({ ...p, chips: START_CHIPS, out: false, numbers: [], ops: [] })), pot: 0, round: 0, phase: 'fin-manche', turn: 0 };
}

const live = (s: State) => s.players.map((p, i) => (!p.out ? i : -1)).filter((i) => i >= 0);

export function startRound(s: State, rng: Rng): State {
  let pot = s.pot;
  const players = s.players.map((p) => {
    if (p.out) return p;
    pot += 1;
    const ops: Op[] = ['+', '-', '/'];
    if (rng.chance(0.3)) ops[rng.int(0, 2)] = '*';
    return { ...p, chips: p.chips - 1, numbers: [rng.int(0, 10), rng.int(0, 10), rng.int(0, 10)], ops, declare: undefined, eqHaut: undefined, eqBas: undefined };
  });
  const st: State = { ...s, players, pot, round: s.round + 1, phase: 'mise1', last: undefined };
  return { ...st, turn: live(st)[0] };
}

/** Mise (0 à 3) du joueur dont c'est le tour ; après la 1re mise, 4e chiffre distribué. */
export function bet(s: State, amount: number, rng: Rng): State {
  const i = s.turn;
  const a = Math.max(0, Math.min(amount, MAX_BET, s.players[i].chips));
  let players = s.players.map((p, k) => (k === i ? { ...p, chips: p.chips - a } : p));
  const order = live(s);
  const pos = order.indexOf(i);
  if (pos < order.length - 1) return { ...s, players, pot: s.pot + a, turn: order[pos + 1] };
  if (s.phase === 'mise1') {
    players = players.map((p) => (p.out ? p : { ...p, numbers: [...p.numbers, rng.int(0, 10)] }));
    return { ...s, players, pot: s.pot + a, phase: 'mise2', turn: order[0] };
  }
  return { ...s, players, pot: s.pot + a, phase: 'annonce', turn: order[0] };
}

/** Annonce et équation(s) du joueur dont c'est le tour. */
export function declare(s: State, d: Declare, eqHaut?: string, eqBas?: string): State {
  const players = s.players.map((p, k) => (k === s.turn ? { ...p, declare: d, eqHaut, eqBas } : p));
  const order = live(s);
  const pos = order.indexOf(s.turn);
  const st = { ...s, players };
  if (pos < order.length - 1) return { ...st, turn: order[pos + 1] };
  return resolve(st);
}

function resolve(s: State): State {
  const values = s.players.map((p) => ({
    haut: p.declare !== 'bas' && p.eqHaut ? parse(p.eqHaut, p)?.value : undefined,
    bas: p.declare !== 'haut' && p.eqBas ? parse(p.eqBas, p)?.value : undefined,
  }));
  const winnersOf = (side: 'haut' | 'bas', exclude: Set<number>) => {
    const cands = live(s).filter((i) => !exclude.has(i) && values[i][side] !== undefined);
    if (!cands.length) return [];
    const d = (i: number) => Math.abs(values[i][side]! - TARGET[side]);
    const min = Math.min(...cands.map(d));
    return cands.filter((i) => Math.abs(d(i) - min) < 1e-9);
  };
  // « Les deux » : il faut gagner seul des deux côtés, sinon on ne touche rien
  const excluded = new Set<number>();
  for (const i of live(s)) {
    if (s.players[i].declare !== 'deux') continue;
    const h = winnersOf('haut', new Set()), b = winnersOf('bas', new Set());
    if (!(h.length === 1 && h[0] === i && b.length === 1 && b[0] === i)) excluded.add(i);
  }
  const haut = winnersOf('haut', excluded), bas = winnersOf('bas', excluded);
  let pot = s.pot;
  const gains = new Array(s.players.length).fill(0);
  const share = (ws: number[], amount: number) => {
    const each = Math.floor(amount / ws.length);
    ws.forEach((i) => (gains[i] += each));
    pot -= each * ws.length;
  };
  if (haut.length && bas.length) { const half = Math.floor(s.pot / 2); share(haut, half); share(bas, s.pot - half); }
  else if (haut.length) share(haut, s.pot);
  else if (bas.length) share(bas, s.pot);
  const players = s.players.map((p, i) => {
    const chips = p.chips + gains[i];
    return { ...p, chips, out: p.out || chips <= 0 };
  });
  const alive = players.filter((p) => !p.out).length;
  return { ...s, players, pot, phase: s.round >= ROUNDS || alive <= 1 ? 'fin' : 'fin-manche', last: { haut, bas, values } };
}

export const ranking = (s: State) => [...s.players].sort((a, b) => b.chips - a.chips);
