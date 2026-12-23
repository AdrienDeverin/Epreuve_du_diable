# Consignes pour les assistants de code

À lire d'abord : `docs/RECAP_CONVERSATION.md` (historique, décisions, état du projet, suite prévue).

- Langue : français pour l'interface, les commentaires et les messages de commit.
- Ne jamais utiliser le nom, le logo, les images ou les extraits de l'émission d'origine dans l'appli.
- Chaque jeu vit dans `src/games/<jeu>/` : `rules.ts` (règles pures, aucun import React), `ai.ts`, `rules.test.ts`, `View.tsx`, puis s'ajoute dans `src/games/registry.ts` (avec sa vidéo de règles si elle existe).
- Tout hasard passe par `createRng(seed)` (src/core/rng.ts) pour que les parties soient reproductibles. Pas de `Math.random()` dans les règles ou l'IA.
- Un retour (issue GitHub) qui contient un rapport de partie doit devenir un test dans `rules.test.ts` avant la correction.
- Avant de terminer : `npm test` et `npm run build` doivent passer.
- Dépôt : https://github.com/AdrienDeverin/Epreuve_du_diable — déploiement par GitHub Actions sur GitHub Pages à chaque push sur `main`.
- Vidéos des règles : `tools/video/` (voir son LISEZMOI).
