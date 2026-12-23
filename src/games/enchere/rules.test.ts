import { createRng } from '../../core/rng';
import { botHoldTime } from './ai';
import { BANK_MS, initialState, isOver, ranking, resolveRound, ROUNDS } from './rules';

const names = [{ name: 'A', human: false }, { name: 'B', human: false }, { name: 'C', human: false }];

describe('Enchère de temps — règles', () => {
  it('le plus long gagne, tout le monde paie son temps', () => {
    const s = resolveRound(initialState(names), [5000, 8000, 2000]);
    expect(s.history[0].winner).toBe(1);
    expect(s.players.map((p) => p.bank)).toEqual([BANK_MS - 5000, BANK_MS - 8000, BANK_MS - 2000]);
    expect(s.players[1].tokens).toBe(1);
  });
  it('une égalité ne rapporte rien et le temps est plafonné', () => {
    let s = resolveRound(initialState(names), [4000, 4000, 1000]);
    expect(s.history[0].winner).toBeNull();
    s = resolveRound(s, [BANK_MS * 2, 0, 0]);
    expect(s.players[0].bank).toBe(0);
  });
  it('une partie entre bots se termine sans réserve négative', () => {
    const rng = createRng(4);
    let s = initialState(names);
    while (!isOver(s)) s = resolveRound(s, s.players.map((_, i) => botHoldTime(s, i, 'diable', rng)));
    expect(s.history).toHaveLength(ROUNDS);
    expect(s.players.every((p) => p.bank >= 0)).toBe(true);
    expect(ranking(s)[0].tokens).toBeGreaterThan(0);
  });
});
