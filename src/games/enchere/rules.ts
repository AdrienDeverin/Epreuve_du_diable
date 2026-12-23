// Enchère de temps : chacun a une réserve de temps secrète. À chaque manche, on garde
// le bouton appuyé : celui qui tient le plus longtemps gagne un jeton, mais tout le monde
// perd le temps qu'il a tenu.

export const BANK_MS = 180_000; // 3 minutes
export const ROUNDS = 9;

export type Player = { name: string; human: boolean; bank: number; tokens: number };
export type RoundResult = { times: number[]; winner: number | null };
export type State = { players: Player[]; round: number; history: RoundResult[] };

export function initialState(players: { name: string; human: boolean }[]): State {
  return { players: players.map((p) => ({ ...p, bank: BANK_MS, tokens: 0 })), round: 1, history: [] };
}

/** times[i] : temps tenu par le joueur i (en ms), plafonné par sa réserve. */
export function resolveRound(s: State, times: number[]): State {
  const t = times.map((x, i) => Math.max(0, Math.min(Math.round(x), s.players[i].bank)));
  const max = Math.max(...t);
  const top = t.flatMap((x, i) => (x === max && max > 0 ? [i] : []));
  const winner = top.length === 1 ? top[0] : null; // égalité : personne ne marque
  const players = s.players.map((p, i) => ({ ...p, bank: p.bank - t[i], tokens: p.tokens + (winner === i ? 1 : 0) }));
  return { players, round: s.round + 1, history: [...s.history, { times: t, winner }] };
}

export const isOver = (s: State) => s.round > ROUNDS;

/** Classement : jetons, puis temps restant pour départager. */
export function ranking(s: State): Player[] {
  return [...s.players].sort((a, b) => b.tokens - a.tokens || b.bank - a.bank);
}

export function formatTime(ms: number): string {
  const s = Math.max(0, ms) / 1000;
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return m > 0 ? `${m} min ${r.toFixed(1).padStart(4, '0')} s` : `${r.toFixed(1)} s`;
}
