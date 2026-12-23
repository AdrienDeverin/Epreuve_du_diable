import { createRng } from '../../core/rng';
import { botBet, botDeclare } from './ai';
import { best, bet, declare, evaluate, initialState, parse, startRound, type State } from './rules';

const names = [{ name: 'A', human: false }, { name: 'B', human: false }, { name: 'C', human: false }];

describe('Équation Haut-Bas — règles', () => {
  it('respecte les priorités de calcul', () => {
    expect(evaluate([2, 3, 4], ['+', '*'])).toBe(14);
    expect(evaluate([8, 2, 1], ['/', '-'])).toBe(3);
    expect(evaluate([1, 0], ['/'])).toBeNull();
  });
  it('vérifie que l’équation utilise exactement les cartes', () => {
    const p = { numbers: [10, 2, 9, 1], ops: ['/', '+', '-'] as const };
    expect(parse('10/2+9-1', { numbers: p.numbers, ops: [...p.ops] })?.value).toBe(13);
    expect(parse('10/2+9', { numbers: p.numbers, ops: [...p.ops] })).toBeNull();
    expect(parse('10*2+9-1', { numbers: p.numbers, ops: [...p.ops] })).toBeNull();
  });
  it('trouve la meilleure équation', () => {
    expect(best([10, 2, 9, 1], ['+', '-', '/'], 20)!.value).toBeCloseTo(18.5, 5); // 10+9-1/2
    expect(best([10, 8, 2, 1], ['+', '+', '/'], 20)!.value).toBeCloseTo(20, 5); // 10+8+2/1
  });
  it('une partie entre bots se termine et conserve les jetons', () => {
    const rng = createRng(8);
    let s: State = initialState(names);
    let guard = 0;
    while (s.phase !== 'fin' && guard++ < 300) {
      if (s.phase === 'fin-manche') s = startRound(s, rng);
      else if (s.phase === 'mise1' || s.phase === 'mise2') s = bet(s, botBet(s, 'normal', rng), rng);
      else { const d = botDeclare(s, 'diable', rng); s = declare(s, d.d, d.eqHaut, d.eqBas); }
    }
    expect(s.phase).toBe('fin');
    expect(s.players.reduce((a, p) => a + p.chips, 0) + s.pot).toBe(60);
  });
});
