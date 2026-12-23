import { createRng } from '../../core/rng';
import { aiMove } from './ai';
import { EDGES, initialState, legalMoves, outcome, play } from './rules';

describe('Bagh-Chal — règles', () => {
  it('a le bon plateau', () => {
    // 40 segments orthogonaux + 16 diagonaux
    expect(EDGES).toHaveLength(56);
  });
  it('les chèvres commencent par poser', () => {
    expect(legalMoves(initialState())).toHaveLength(21);
  });
  it('un tigre capture en sautant', () => {
    let s = initialState();
    s = play(s, { to: 1 }); // chèvre à côté du tigre du coin 0
    const jumps = legalMoves(s).filter((m) => m.over === 1);
    expect(jumps).toEqual([{ from: 0, to: 2, over: 1 }]);
    s = play(s, jumps[0]);
    expect(s.captured).toBe(1);
  });
  it('une partie IA contre IA se termine', () => {
    const rng = createRng(9);
    let s = initialState();
    let n = 0;
    while (!outcome(s) && n++ < 250) s = play(s, aiMove(s, 'normal', rng));
    expect(outcome(s)).not.toBeNull();
  });
});
