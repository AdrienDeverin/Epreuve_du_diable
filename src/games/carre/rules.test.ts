import { createRng } from '../../core/rng';
import type { Difficulty } from '../../core/types';
import { createPuzzle, HOLES, solve } from './ai';
import {
  CELLS, initialState, isLegal, isMagic, LINES, lineStatus, lineSum, play, randomMagicSquare, TARGET, TOP_MIDDLE, type State,
} from './rules';

// Carré de référence (méthode siamoise), écrit à la main
const SIAMOIS = [
  30, 39, 48, 1, 10, 19, 28,
  38, 47, 7, 9, 18, 27, 29,
  46, 6, 8, 17, 26, 35, 37,
  5, 14, 16, 25, 34, 36, 45,
  13, 15, 24, 33, 42, 44, 4,
  21, 23, 32, 41, 43, 3, 12,
  22, 31, 40, 49, 2, 11, 20,
];
const partie = (seed: number, difficulty: Difficulty) => initialState(createPuzzle(createRng(seed), difficulty));
const vides = (s: State) => s.board.flatMap((n, cell) => (n === 0 ? [cell] : []));

describe('Carré magique — règles', () => {
  it('reconnaît un carré magique', () => {
    expect(LINES).toHaveLength(16);
    expect(isMagic(SIAMOIS)).toBe(true);
  });

  it('refuse une grille incomplète, un doublon ou une ligne fausse', () => {
    expect(isMagic(SIAMOIS.map((n) => (n === 25 ? 0 : n)))).toBe(false);
    expect(isMagic(Array(CELLS).fill(25))).toBe(false); // toutes les sommes font 175, mais un seul nombre
    const echange = [...SIAMOIS];
    [echange[0], echange[1]] = [echange[1], echange[0]]; // la ligne reste juste, pas les colonnes
    expect(isMagic(echange)).toBe(false);
  });

  it('les diagonales comptent', () => {
    // Décaler les lignes garde les lignes et les colonnes justes, mais casse une diagonale
    const decale = [...SIAMOIS.slice(7), ...SIAMOIS.slice(0, 7)];
    expect(LINES.filter((l) => l.kind !== 'diagonale').every((l) => lineSum(decale, l) === TARGET)).toBe(true);
    expect(isMagic(decale)).toBe(false);
  });

  it('signale les totaux justes, faux ou en cours', () => {
    const ligne = LINES[0];
    const avec = (...n: number[]) => [...n, ...Array(CELLS - n.length).fill(0)];
    expect(lineStatus(SIAMOIS, ligne)).toBe('juste');
    expect(lineStatus(avec(30, 39), ligne)).toBe('encours');
    expect(lineStatus(avec(49, 48, 47, 46), ligne)).toBe('faux'); // déjà trop, sans être pleine
    expect(lineStatus(avec(1, 2, 3, 4, 5, 6, 7), ligne)).toBe('faux');
  });

  it('pose, échange, efface et annule', () => {
    let s = partie(1, 'diable');
    s = play(s, { type: 'poser', cell: 0, n: 30 });
    s = play(s, { type: 'poser', cell: 1, n: 39 });
    s = play(s, { type: 'poser', cell: 0, n: 39 }); // déjà posé en case 1 : échange
    expect(s.board.slice(0, 2)).toEqual([39, 30]);
    s = play(s, { type: 'poser', cell: 5, n: 30 }); // vers une case vide : déplacement
    expect([s.board[1], s.board[5]]).toEqual([0, 30]);
    s = play(s, { type: 'effacer', cell: 5 });
    expect(s.board).not.toContain(30);
    s = play(s, { type: 'annuler' });
    expect(s.board[5]).toBe(30);
  });

  it('les nombres donnés ne bougent pas', () => {
    const s = partie(1, 'diable');
    expect(isLegal(s, { type: 'poser', cell: TOP_MIDDLE, n: 5 })).toBe(false);
    expect(isLegal(s, { type: 'effacer', cell: TOP_MIDDLE })).toBe(false);
    expect(isLegal(s, { type: 'poser', cell: 0, n: 1 })).toBe(false);
    expect(isLegal(s, { type: 'poser', cell: 0, n: 50 })).toBe(false);
    expect(play(s, { type: 'poser', cell: 0, n: 1 })).toBe(s);
  });

  it('un indice donne le bon nombre et bloque la case', () => {
    let s = partie(2, 'facile');
    const [a, b] = vides(s);
    s = play(s, { type: 'poser', cell: b, n: s.puzzle.solution[a] }); // mauvais endroit
    s = play(s, { type: 'indice', cell: a });
    expect(s.board[a]).toBe(s.puzzle.solution[a]);
    expect(s.board[b]).toBe(0);
    expect(s.hints).toBe(1);
    expect(isLegal(s, { type: 'effacer', cell: a })).toBe(false);
    expect(isLegal(s, { type: 'annuler' })).toBe(false);
  });

  it('gagne dès que la grille est juste, puis la partie est finie', () => {
    let s = partie(3, 'normal');
    for (const cell of vides(s)) {
      expect(s.over).toBeNull();
      s = play(s, { type: 'poser', cell, n: s.puzzle.solution[cell] });
    }
    expect(s.over).toBe('gagne');
    expect(isLegal(s, { type: 'annuler' })).toBe(false);
  });

  it('au niveau Diable, accepte un autre carré que celui prévu, sans indice', () => {
    let s = partie(4, 'diable');
    expect(s.puzzle.solution).not.toEqual(SIAMOIS);
    expect(isLegal(s, { type: 'indice', cell: 0 })).toBe(false);
    for (const cell of vides(s)) s = play(s, { type: 'poser', cell, n: SIAMOIS[cell] });
    expect(s.over).toBe('gagne');
  });
});

describe('Carré magique — fabrication des grilles', () => {
  it('ne tire que des carrés magiques, avec le 1 en haut au milieu si demandé', () => {
    for (let seed = 0; seed < 200; seed++) {
      expect(isMagic(randomMagicSquare(createRng(seed)))).toBe(true);
      const diable = randomMagicSquare(createRng(seed), true);
      expect(isMagic(diable)).toBe(true);
      expect(diable[TOP_MIDDLE]).toBe(1);
    }
  });

  it('la même graine redonne la même grille', () => {
    expect(partie(123456, 'normal')).toEqual(partie(123456, 'normal'));
    expect(partie(123456, 'normal').board).not.toEqual(partie(123457, 'normal').board);
  });

  it('Facile et Normal se trouvent par déduction', () => {
    for (let seed = 0; seed < 40; seed++) {
      const facile = partie(seed, 'facile');
      expect(vides(facile)).toHaveLength(HOLES.facile);
      expect(solve(facile.board, true)).toEqual(facile.puzzle.solution);
      const normal = partie(seed, 'normal');
      expect(vides(normal).length).toBeGreaterThan(HOLES.facile);
      expect(vides(normal).length).toBeLessThanOrEqual(HOLES.normal);
      expect(solve(normal.board)).toEqual(normal.puzzle.solution);
    }
  });

  it('Diable ne donne que le 1', () => {
    const s = partie(9, 'diable');
    expect(vides(s)).toHaveLength(CELLS - 1);
    expect(s.board[TOP_MIDDLE]).toBe(1);
    expect(solve(s.board)).toBeNull();
  });
});
