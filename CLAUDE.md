# Consignes pour les assistants de code

- Langue : français pour l'interface, les commentaires et les messages de commit.
- Ne jamais utiliser le nom, le logo ou les visuels de l'émission d'origine dans l'appli.
- Chaque jeu vit dans `src/games/<jeu>/` : `rules.ts` (règles pures, aucun import React), `ai.ts`, `rules.test.ts`, `View.tsx`.
- Tout hasard passe par `createRng(seed)` (src/core/rng.ts) pour que les parties soient reproductibles. Pas de `Math.random()` dans les règles ou l'IA.
- Un retour (issue GitHub) qui contient un rapport de partie doit devenir un test dans `rules.test.ts` avant la correction.
- Avant de terminer : `npm test` et `npm run build` doivent passer.
- Dépôt : https://github.com/AdrienDeverin/Epreuve_du_diable — déploiement par GitHub Actions sur GitHub Pages.
