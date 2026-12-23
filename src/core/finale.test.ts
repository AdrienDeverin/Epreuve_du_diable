import { chipsFinale } from './finale';

const table = (...chips: number[]) => [
  { name: 'Toi', human: true, chips: chips[0] },
  { name: 'Méphisto', human: false, chips: chips[1] },
  { name: 'Lilith', human: false, chips: chips[2] },
];
const duo = (...chips: number[]) => [
  { name: 'Joueur 1', human: true, chips: chips[0] },
  { name: 'Joueur 2', human: true, chips: chips[1] },
  { name: 'Méphisto', human: false, chips: chips[2] },
];

describe('Fin des jeux à jetons', () => {
  it('le plus riche gagne seul', () => {
    expect(chipsFinale(table(30, 20, 10), false)).toEqual({ result: 'victoire', text: 'Victoire avec 30 jetons !' });
    expect(chipsFinale(table(10, 30, 20), false)).toEqual({ result: 'defaite', text: 'Défaite : Méphisto finit avec 30 jetons.' });
  });
  it('une égalité en tête avec un bot n’est pas une victoire', () => {
    expect(chipsFinale(table(25, 25, 10), false)).toEqual({ result: 'egalite', text: 'Égalité en tête : Toi et Méphisto, avec 25 jetons chacun.' });
    expect(chipsFinale(table(20, 20, 20), false).text).toBe('Égalité en tête : Toi, Méphisto et Lilith, avec 20 jetons chacun.');
  });
  it('deux bots à égalité devant le joueur : défaite', () => {
    expect(chipsFinale(table(10, 25, 25), false)).toEqual({ result: 'defaite', text: 'Défaite : Méphisto et Lilith finissent avec 25 jetons.' });
  });
  it('en duo, l’égalité ne donne pas la victoire au Joueur 1', () => {
    expect(chipsFinale(duo(25, 25, 10), true).result).toBe('egalite');
    expect(chipsFinale(duo(10, 30, 20), true)).toEqual({ result: 'victoire', text: 'Joueur 2 gagne avec 30 jetons.' });
  });
});
