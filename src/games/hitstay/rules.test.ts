import { createRng } from '../../core/rng';
import { botBet, botHits } from './ai';
import { hit, initialState, placeBet, startRound, stay, total, type State } from './rules';

const names = [{ name: 'A', human: false }, { name: 'B', human: false }, { name: 'C', human: false }];

describe('Hit, Stay — règles', () => {
  it('une manche démarre avec une limite de 16 à 23 et une carte chacun', () => {
    const s = startRound(initialState(names), createRng(1));
    expect(s.limit).toBeGreaterThanOrEqual(16);
    expect(s.limit).toBeLessThanOrEqual(23);
    expect(s.players.every((p) => p.cards.length === 1 && p.chips === 19)).toBe(true);
    expect(s.pot).toBe(3);
  });

  it('le plus proche de la limite sans dépasser remporte le pot', () => {
    let s: State = startRound(initialState(names), createRng(2));
    s = placeBet(placeBet(placeBet(s, 0), 0), 0);
    expect(s.phase).toBe('jeu');
    // On force des mains connues
    s = { ...s, limit: 20, players: s.players.map((p, i) => ({ ...p, cards: [[10, 9], [10, 5], [10, 8]][i] })) };
    s = stay(stay(stay(s)));
    expect(s.winners).toEqual([0]);
    expect(s.players[0].chips).toBe(19 + 3);
  });

  it('une partie entre bots se termine', () => {
    const rng = createRng(5);
    let s = initialState(names);
    let guard = 0;
    while (s.phase !== 'fin' && guard++ < 500) {
      if (s.phase === 'fin-manche') s = startRound(s, rng);
      else if (s.phase === 'mise') s = placeBet(s, botBet(s, 'normal', rng));
      else s = botHits(s, 'normal', rng) ? hit(s) : stay(s);
    }
    expect(s.phase).toBe('fin');
    expect(s.players.reduce((a, p) => a + p.chips, 0) + s.pot).toBe(60);
    expect(s.players.every((p) => total(p) >= 0)).toBe(true);
  });
});
