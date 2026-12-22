import { createRng } from '../../core/rng';
import { aiMove } from './ai';
import { ADJ, initialState, legalMoves, outcome, play, type State } from './rules';

describe('Moulin — règles', () => {
  it('a des voisinages symétriques', () => {
    ADJ.forEach((ns, i) => ns.forEach((j) => expect(ADJ[j]).toContain(i)));
  });

  it('commence par 24 poses possibles', () => {
    expect(legalMoves(initialState())).toHaveLength(24);
  });

  it('un moulin donne le droit de retirer un pion', () => {
    let s: State = initialState();
    s = play(s, { to: 0 }); // J1
    s = play(s, { to: 9 }); // J2
    s = play(s, { to: 1 }); // J1
    s = play(s, { to: 10 }); // J2
    const ms = legalMoves(s).filter((m) => m.to === 2);
    expect(ms.length).toBe(2); // retirer 9 ou 10
    expect(ms.every((m) => m.remove === 9 || m.remove === 10)).toBe(true);
  });

  it('une partie IA contre IA se termine', () => {
    const rng = createRng(3);
    let s = initialState();
    let guard = 0;
    while (!outcome(s) && guard++ < 400) s = play(s, aiMove(s, guard % 2 ? 'normal' : 'facile', rng));
    expect(outcome(s)).not.toBeNull();
  });
});
