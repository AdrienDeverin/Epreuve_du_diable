import { createRng } from '../../core/rng';
import { botCard, profilesFor } from './ai';
import { initialState, isOver, playRound, roundWinner, eliminated, ROUNDS } from './rules';

describe('Plus petit nombre unique — règles', () => {
  it('trouve le plus petit nombre unique', () => {
    expect(roundWinner([1, 1, 3, 2, 3])).toBe(3); // 2 est le plus petit unique
    expect(roundWinner([2, 2, 4, 4])).toBeNull();
    expect(roundWinner([5, 6, 7])).toBe(0);
  });

  it('retire la carte jouée et rend la main quand elle est vide', () => {
    let s = initialState(['A', 'B', 'C']);
    for (let c = 1; c <= 8; c++) s = playRound(s, [c, c, 9 - c]);
    expect(s.players[0].hand).toHaveLength(8);
  });

  it('refuse une carte déjà jouée', () => {
    let s = initialState(['A', 'B', 'C']);
    s = playRound(s, [1, 2, 3]);
    expect(() => playRound(s, [1, 3, 4])).toThrow();
  });

  it('une partie complète entre bots se termine avec un éliminé', () => {
    const rng = createRng(11);
    let s = initialState(['A', 'B', 'C', 'D', 'E'], -1);
    const profiles = profilesFor('diable', 5, rng);
    while (!isOver(s)) s = playRound(s, s.players.map((_, i) => botCard(s, i, profiles[i], rng)));
    expect(s.history).toHaveLength(ROUNDS);
    expect(eliminated(s).length).toBeGreaterThan(0);
  });
});
