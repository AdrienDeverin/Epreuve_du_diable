import { existsSync } from 'node:fs';
import { GAMES } from './registry';

describe('Liste des jeux', () => {
  // La vidéo est facultative (un nouveau jeu peut arriver sans), mais un lien doit mener à un fichier.
  it('les vidéos des règles déclarées existent', () => {
    const missing = GAMES.filter((g) => g.video && !existsSync(`static/${g.video}`)).map((g) => g.id);
    expect(missing).toEqual([]);
  });
});
