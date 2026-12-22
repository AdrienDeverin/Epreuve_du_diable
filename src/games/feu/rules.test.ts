import { createRng } from '../../core/rng';
import { aiGuess } from './ai';
import { allEquations, filterCandidates, isValidEquation, niceEquations, score, isSolved, type Attempt } from './rules';

describe('Feu tricolore — règles', () => {
  it('reconnaît les équations justes et fausses', () => {
    expect(isValidEquation('12+35=47')).toBe(true);
    expect(isValidEquation('12+35=48')).toBe(false);
    expect(isValidEquation('01+35=36')).toBe(false); // zéro devant
    expect(isValidEquation('9/0+1=10')).toBe(false);
    expect(isValidEquation('56/7=008')).toBe(false);
    expect(isValidEquation('100/4=25')).toBe(true);
  });

  it('génère uniquement des équations valides', () => {
    const all = allEquations();
    expect(all.length).toBeGreaterThan(5000);
    for (const eq of all.slice(0, 2000)) expect(isValidEquation(eq)).toBe(true);
    expect(all).toContain('12+35=47');
  });

  it('colore comme Wordle, doublons compris', () => {
    expect(score('12+35=47', '12+35=47').every((c) => c === 'vert')).toBe(true);
    // le secret a trois "1" dont deux bien placés : un seul "1" en trop devient jaune
    expect(score('11+11=22', '21+10=31')).toEqual(
      ['jaune', 'vert', 'vert', 'vert', 'rouge', 'vert', 'jaune', 'rouge']
    );
  });

  it('les équations « intéressantes » excluent les cas triviaux', () => {
    const nice = niceEquations();
    expect(nice.length).toBeGreaterThan(1000);
    expect(nice).not.toContain('6895*0=0');
    expect(nice).toContain('12+35=47');
  });

  it("l'IA trouve aussi un secret trivial", () => {
    const rng = createRng(5);
    const secret = '6895*0=0';
    const attempts: Attempt[] = [];
    for (let i = 0; i < 20; i++) {
      const g = aiGuess(attempts, 'normal', rng);
      const colors = score(g, secret);
      attempts.push({ guess: g, colors });
      if (isSolved(colors)) break;
    }
    expect(attempts.at(-1)!.guess).toBe(secret);
  });

  it("l'IA finit par trouver", () => {
    const rng = createRng(42);
    const secret = '48-19=29';
    const attempts: Attempt[] = [];
    for (let i = 0; i < 12; i++) {
      const g = aiGuess(attempts, 'normal', rng);
      const colors = score(g, secret);
      attempts.push({ guess: g, colors });
      if (isSolved(colors)) break;
    }
    expect(attempts.at(-1)!.guess).toBe(secret);
    expect(filterCandidates(niceEquations(), attempts)).toEqual([secret]);
  });
});
