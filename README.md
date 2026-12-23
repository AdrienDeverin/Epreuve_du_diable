# Épreuves

Application personnelle de jeux de stratégie et de logique, en solo contre l'ordinateur ou à deux sur le même téléphone.
Les jeux sont inspirés de ceux d'une émission de jeux de réflexion ; le nom, les visuels et les textes de l'appli sont originaux.

C'est une application web installable (PWA) : elle s'installe sur Android depuis Chrome et fonctionne hors ligne.

## Jeux disponibles (12)

| Jeu | Modes | IA |
| --- | --- | --- |
| Feu tricolore d'équations | Duel contre l'IA, solo | Solveur qui filtre les équations possibles |
| Hexagone | Contre l'IA, entraînement | Solveur ralenti, avec un taux d'erreur |
| Moulin | Contre l'IA, duo même téléphone | Minimax alpha-bêta (profondeur 1 à 4) |
| Plus petit nombre unique | Contre 4 bots | Bots à profils (prudent, agressif, imprévisible, calculateur) |
| Bagh-Chal | Chèvres ou tigres contre l'IA, duo | Minimax (profondeur 1 à 4) |
| Hit, Stay | Contre 2 bots, duo + 1 bot | Calcul du risque de dépasser la limite |
| Enchère de temps | Contre 2 bots, duo + 1 bot (deux zones à presser) | Répartition de la réserve, sacrifices |
| Gomoku à l'aveugle | Contre l'IA, duo | Heuristique d'alignement avec une mémoire qui s'efface |
| Wall Go | Contre l'IA, duo | Minimax + territoire atteint en premier |
| Pelouse | Contre l'IA, duo | Évalue tous les placements (carré, remplissage, gêne) |
| Équation Haut-Bas | Contre 2 bots, duo + 1 bot | Teste toutes les équations, mise selon la distance à 1 ou 20 |
| Gradation | Contre l'IA, duo (passe le téléphone) | Probabilités d'après la teinte du cube adverse |

Chaque IA a 3 niveaux : Facile, Normal, Diable.

## Campagne « 7 jours »

Huit candidats, une épreuve par jour, des pièces à gagner et, chaque soir, un duel de survie en prison pour les deux moins riches.
La progression est enregistrée sur l'appareil. Règles détaillées dans `docs/RECAP_CONVERSATION.md`.

## Lancer en local

Prérequis : Node.js 22 ou plus.

```bash
npm install
npm run dev      # ouvre l'appli sur http://localhost:5173 (et sur le réseau local, pour tester au téléphone)
npm test         # tests des règles et des IA
npm run build    # version de production dans dist/
```

Pour tester sur le téléphone sans déployer : PC et téléphone sur le même Wi-Fi, `npm run dev`, puis ouvrir dans Chrome l'adresse « Network » affichée.

## Déploiement

Le dépôt est sur GitHub. Chaque push sur `main` lance GitHub Actions (`.github/workflows/deploy.yml`) : tests, construction, puis publication sur GitHub Pages.

Réglage à faire une seule fois : **Settings > Pages > Build and deployment > Source : GitHub Actions**.
L'adresse de l'appli est ensuite `https://adriendeverin.github.io/Epreuve_du_diable/` (aussi affichée dans l'onglet **Actions**, sur le job `deploy`).

Les fichiers `.gitlab-ci.yml`, `.gitlab/` et `lier-gitlab.ps1` ne servent que si le projet passe un jour sur GitLab.

Sur Android : ouvrir l'adresse dans Chrome, menu ⋮, **Installer l'application**. Les mises à jour arrivent à la réouverture de l'appli (parfois il faut la fermer et la rouvrir une fois).

## Donner un retour

1. En fin de partie, toucher **Copier le rapport**.
2. Sur GitHub, onglet **Issues > New issue**, choisir le modèle **Retour** et coller le rapport.

Le rapport contient le numéro de partie (seed) et la liste des coups : on peut rejouer exactement la même partie en saisissant ce numéro avant de jouer.

## Structure du code

```
src/
  core/        hasard reproductible (rng), types communs, rapport de partie
  ai/          minimax générique, réutilisable par tous les jeux de plateau
  campagne/    campagne « 7 jours » (règles, sauvegarde, écran)
  ui/          éléments d'interface partagés (bas de page, journal)
  games/
    <jeu>/
      rules.ts       règles pures, sans interface
      ai.ts          IA du jeu
      rules.test.ts  tests
      View.tsx       écran du jeu
    registry.ts      liste des jeux affichés à l'accueil
static/        manifest, service worker, icônes (copiés tels quels)
```

Règle d'or : `rules.ts` ne dépend jamais de l'interface. Les règles se testent seules et l'IA s'y branche directement.

### Ajouter un jeu

1. Créer `src/games/<jeu>/` avec `rules.ts`, `ai.ts`, `rules.test.ts`, `View.tsx`.
2. Dans `View.tsx`, passer à `GameFooter` le résultat du joueur (`result`, null tant que la partie n'est pas finie) : la campagne s'en sert.
3. L'ajouter dans `src/games/registry.ts`.
4. `npm test` puis `npm run build` avant de pousser.

## Suite possible

- Puzzles solo (balance, carré magique 7×7, tour du cavalier) et mode campagne « 7 jours » (pièces, prison).
- Vidéos des règles pour les 8 derniers jeux (scripts dans `tools/video/`).
- Duo en ligne et classements.

Les jeux qui reposent sur la langue (coréenne dans l'émission), comme « Mot caché », sont volontairement écartés.
