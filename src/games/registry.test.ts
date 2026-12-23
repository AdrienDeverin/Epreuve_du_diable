import { existsSync } from 'node:fs';
import { GAMES } from './registry';

describe('Liste des jeux', () => {
  it.each(GAMES.map((g) => [g.id, g.video] as const))('%s : la vidéo des règles existe', (_id, video) => {
    expect(video).toMatch(/^\.\/videos\/.+\.mp4$/);
    expect(existsSync(`static/${video}`)).toBe(true);
  });
});
