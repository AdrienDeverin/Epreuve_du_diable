import { createRng } from '../../core/rng';
import { aiMove, aiStone } from './ai';
import { bestSquare, initialState, isOver, N, ORIENTATIONS, placements, placeStone, play, result } from './rules';

describe('Pelouse — règles', () => {
  it('les orientations sont correctes', () => {
    expect(ORIENTATIONS[4]).toHaveLength(1); // carré 2×2
    expect(ORIENTATIONS[0]).toHaveLength(2); // domino
    expect(ORIENTATIONS[12]).toHaveLength(1); // croix
  });
  it('trouve le plus grand carré', () => {
    const g = Array(N * N).fill(0);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g[r * N + c] = 1;
    expect(bestSquare(g, 1)).toBe(3);
  });
  it('une pièce doit toucher son territoire', () => {
    const s = initialState(createRng(1));
    const ps = placements(s, 0);
    expect(ps.length).toBeGreaterThan(0);
  });
  it('une partie IA contre IA se termine', () => {
    const rng = createRng(3);
    let s = initialState(rng);
    while (!isOver(s)) {
      if (s.coupons[s.turn - 1].pierre > 0) { const c = aiStone(s); if (c !== null) s = placeStone(s, c); }
      s = play(s, aiMove(s, 'diable', rng));
    }
    const r = result(s);
    expect(r.sq[0] + r.sq[1]).toBeGreaterThan(2);
  });
});
