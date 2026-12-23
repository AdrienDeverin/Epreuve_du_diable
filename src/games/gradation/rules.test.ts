import { createRng } from '../../core/rng';
import { aiCube } from './ai';
import { duel, gameOver, initialState, matchOver, nextGame, playCube, toPlay } from './rules';

describe('Gradation — règles', () => {
  it('le plus grand gagne, sauf le 1 contre le 7', () => {
    expect(duel(5, 3)).toBe(0);
    expect(duel(1, 7)).toBe(0);
    expect(duel(7, 1)).toBe(1);
    expect(duel(4, 4)).toBeNull();
  });
  it('le premier joueur alterne', () => {
    let s = initialState();
    expect(toPlay(s)).toBe(0);
    s = playCube(s, 3);
    expect(toPlay(s)).toBe(1);
    s = playCube(s, 5);
    expect(s.history[0]).toEqual({ cubes: [3, 5], winner: 1 });
    expect(toPlay(s)).toBe(1);
  });
  it('un match IA contre IA se termine', () => {
    const rng = createRng(6);
    let s = initialState();
    let guard = 0;
    while (!matchOver(s) && guard++ < 10) {
      while (!gameOver(s)) s = playCube(s, aiCube(s, guard % 2 ? 'diable' : 'normal', rng));
      if (!matchOver(s)) s = nextGame(s);
    }
    expect(s.games[0] + s.games[1]).toBeGreaterThan(0);
  });
});
