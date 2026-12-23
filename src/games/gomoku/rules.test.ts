import { createRng } from '../../core/rng';
import { aiAction, updateMemory, type Memory } from './ai';
import { claim, idx, initialState, isLineOfFive, place, type State } from './rules';

describe('Gomoku à l\'aveugle — règles', () => {
  it('reconnaît une ligne de 5', () => {
    expect(isLineOfFive([idx(0, 0), idx(0, 1), idx(0, 2), idx(0, 3), idx(0, 4)])).toBe(true);
    expect(isLineOfFive([idx(4, 0), idx(3, 1), idx(2, 2), idx(1, 3), idx(0, 4)])).toBe(true);
    expect(isLineOfFive([idx(0, 0), idx(0, 1), idx(0, 2), idx(0, 3), idx(0, 5)])).toBe(false);
  });
  it('une annonce fausse fait perdre', () => {
    let s: State = initialState();
    for (let c = 0; c < 4; c++) { s = place(s, idx(0, c)); s = place(s, idx(5, c)); }
    s = place(s, idx(9, 9)); // J1 se trompe de case
    s = place(s, idx(0, 4)); // J2 pose sur la ligne de J1
    const r = claim(s, [0, 1, 2, 3, 4].map((c) => idx(0, c)));
    expect(r.result?.winner).toBe(2);
  });
  it("l'IA parfaite annonce sa ligne quand elle l'a", () => {
    const rng = createRng(1);
    let s = initialState();
    let mem: Memory = Array(121).fill(0);
    let guard = 0;
    while (!s.result && guard++ < 200) {
      const a = aiAction(s, mem, s.turn, 'diable', rng);
      if (a.type === 'claim') { s = claim(s, a.cells); break; }
      s = place(s, a.cell);
      mem = updateMemory(mem, s, a.cell, 'diable', rng);
    }
    expect(s.result).not.toBeNull();
    expect(s.result!.reason).toMatch(/Gomoku annoncé|Grille pleine/);
  });
});
