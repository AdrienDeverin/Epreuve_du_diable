import { createRng } from '../../core/rng';
import { aiMove } from './ai';
import { id, initialState, legalMoves, outcome, play, reachable, regions, type State } from './rules';

describe('Wall Go — règles', () => {
  it('un pion atteint 13 cases au plus (0 à 2 pas)', () => {
    const s = initialState();
    expect(reachable(s, id(3, 3)).length).toBeLessThanOrEqual(13);
    expect(reachable(s, id(1, 1))).toHaveLength(11); // (1,1) : 2 cases hors du plateau
  });
  it('au départ, tout le plateau est une seule zone', () => {
    expect(regions(initialState())).toHaveLength(1);
    expect(outcome(initialState())).toBeNull();
  });
  it('un coin fermé par deux murs devient une zone', () => {
    let s: State = initialState();
    s = play(s, { piece: 0, to: id(0, 0), wall: 'E' });
    s = play(s, { piece: 0, to: id(1, 5), wall: 'N' });
    s = play(s, { piece: 0, to: id(0, 0), wall: 'S' });
    expect(regions(s).some((z) => z.length === 1 && z[0] === id(0, 0))).toBe(true);
  });
  it('une partie IA contre IA se termine', () => {
    const rng = createRng(2);
    let s = initialState();
    let n = 0;
    while (!outcome(s) && n++ < 200) s = play(s, aiMove(s, 'normal', rng));
    expect(outcome(s)).not.toBeNull();
    expect(legalMoves(s).length).toBeGreaterThan(0);
  });
});
