import { createRng } from '../../core/rng';
import { CELLS, LINES, isCorrect, isLine, newBoard, newTargets, solutions } from './rules';

describe('Hexagone — règles', () => {
  it('a 19 cases et 27 lignes', () => {
    expect(CELLS).toHaveLength(19);
    expect(LINES).toHaveLength(27);
  });

  it('chaque cible a au moins une solution', () => {
    const rng = createRng(7);
    const board = newBoard(rng);
    for (const t of newTargets(board, rng)) expect(solutions(board, t).length).toBeGreaterThan(0);
  });

  it("accepte une ligne dans n'importe quel ordre, refuse le reste", () => {
    const [a, b, c] = LINES[0];
    expect(isLine([c, a, b])).toBe(true);
    expect(isLine([0, 1, 18])).toBe(false);
    const board = CELLS.map(() => 5);
    expect(isCorrect(board, [a, b, c], 15)).toBe(true);
    expect(isCorrect(board, [a, b, c], 14)).toBe(false);
  });
});
