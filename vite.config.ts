import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import pkg from './package.json';

// Version affichée dans l'appli et dans les rapports de partie.
// En CI GitLab, on y ajoute le court hash du commit.
const commit = process.env.CI_COMMIT_SHORT_SHA ?? 'local';

export default defineConfig({
  base: './',            // chemins relatifs : marche sur GitLab Pages quel que soit le sous-dossier
  publicDir: 'static',   // "public/" est réservé au dossier publié par GitLab Pages
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(`${pkg.version}+${commit}`),
  },
  test: {
    globals: true,
    environment: 'node',
  },
});
