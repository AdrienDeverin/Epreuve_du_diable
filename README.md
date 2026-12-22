# Épreuves

Application personnelle de jeux de stratégie et de logique, en solo contre l'ordinateur ou à deux sur le même téléphone.
Les jeux sont inspirés de ceux d'une émission de jeux de réflexion ; le nom, les visuels et les textes de l'appli sont originaux.

C'est une application web installable (PWA) : elle s'installe sur Android depuis Chrome et fonctionne hors ligne.

## Jeux disponibles (lot 1)

| Jeu | Modes | IA |
| --- | --- | --- |
| Feu tricolore d'équations | Duel contre l'IA, solo | Solveur qui filtre les équations possibles |
| Hexagone | Contre l'IA, entraînement | Solveur ralenti, avec un taux d'erreur |
| Moulin | Contre l'IA, duo même téléphone | Minimax alpha-bêta (profondeur 1 à 4) |
| Plus petit nombre unique | Contre 4 bots | Bots à profils (prudent, agressif, imprévisible, calculateur) |

Chaque IA a 3 niveaux : Facile, Normal, Diable.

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
2. L'ajouter dans `src/games/registry.ts`.
3. `npm test` puis `npm run build` avant de pousser.

## Prochains lots prévus

- Lot 2 : Bagh-Chal, Hit Stay, Enchère de temps, Gomoku à l'aveugle, Mot caché.
- Lot 3 : Wall Go, Pelouse, Équation Haut-Bas, Gradation, puzzles bonus, mode campagne « 7 jours ».
- Lot 4 : duo en ligne et classements.
