# Récapitulatif du projet « Épreuves »

Historique des décisions prises avec Claude (conversation de décembre 2026), pour reprendre le travail sans rien perdre.

## Origine

Application personnelle de jeux de réflexion inspirés de l'émission Netflix *À l'épreuve du diable* (*The Devil's Plan*, 3 saisons : 2023, 2025, novembre 2026).
Objectif : jouer en solo contre une IA, ou à deux sur le même téléphone (Android).

Étude de départ (inventaire des jeux des 3 saisons, verdict solo/duo, règles réécrites, approche IA) :
https://claude.ai/artifact/FTXYD9w74CqEMfruDxX26s

Le nom de l'émission, son logo, ses images et ses extraits vidéo ne doivent jamais apparaître dans l'appli (droits Netflix).
L'appli s'appelle « Épreuves » ; visuels, textes, vidéos et musique sont originaux.

## Décisions techniques

| Sujet | Choix | Pourquoi |
| --- | --- | --- |
| Type d'appli | Application web installable (PWA) | Pas de store ; une mise à jour = un push ; marche hors ligne ; Android suffit |
| Langage | TypeScript + React + Vite | Typage utile pour des règles pleines de cas particuliers |
| Tests | Vitest (`npm test`) | Les règles et les IA se testent sans interface |
| Hébergement | GitHub Pages via GitHub Actions | Le dépôt est sur GitHub (GitLab était prévu au départ, abandonné) |
| IA | Sans apprentissage : minimax, bots à probabilités, solveurs bridés | Simple, hors ligne, 3 niveaux (Facile, Normal, Diable) |

- Dépôt : https://github.com/AdrienDeverin/Epreuve_du_diable
- Appli en ligne : https://adriendeverin.github.io/Epreuve_du_diable/
- Dossier local : `C:\GitHub\Apps_Perso\Epreuves`
- Déploiement : `.github/workflows/deploy.yml` (tests, build, publication) à chaque push sur `main`. Réglage GitHub : Settings > Pages > Source : GitHub Actions.
- Les fichiers `.gitlab-ci.yml`, `.gitlab/`, `lier-gitlab.ps1` et `installer-github.ps1` ne servent plus (restes de la mise en place) ; ils peuvent être supprimés.

## Ce qui est fait

**Lot 1 : 4 jeux**, chacun dans `src/games/<jeu>/` (`rules.ts`, `ai.ts`, `rules.test.ts`, `View.tsx`) :

| Jeu (saison) | Modes | IA |
| --- | --- | --- |
| Feu tricolore d'équations (S3, finale) | Duel contre l'IA, solo | Filtre les équations compatibles ; secrets tirés parmi les équations « intéressantes » (pas de ×0, ÷1…) |
| Hexagone (S1, finale) | Contre l'IA, entraînement | Connaît le plateau, mais buzze après un délai et peut se tromper |
| Moulin (S1, finale) | Contre l'IA, duo même téléphone | Minimax alpha-bêta, profondeur 1 à 4 (moins de 0,25 s par coup) |
| Plus petit nombre unique (S2, prison) | Contre 4 bots | Profils : prudent, agressif, imprévisible, calculateur |

Aussi en place :

- Hasard reproductible : chaque partie a un numéro (seed) ; le saisir avant de jouer rejoue la même partie.
- Bouton « Copier le rapport » en fin de partie (version, seed, mode, coups joués) à coller dans une issue GitHub (modèle « Retour »).
- Carte « Installer l'appli » sur l'accueil (bouton d'installation Chrome, sinon marche à suivre).
- Onglets « Partie » / « Règles » à l'ouverture de chaque jeu ; l'onglet Règles montre une vidéo de ~18 s (voix off synthétique + musique) puis le texte.
  Bouton « ? » pendant la partie pour revoir les règles. Vidéos dans `static/videos/`, scripts de fabrication dans `tools/video/`.
- Une vidéo globale des règles des 4 jeux (1 min 19 s, sans son) a aussi été faite, hors du dépôt.

**Lots 2 et 3 : 8 jeux de plus** (même structure) : Bagh-Chal, Hit Stay, Enchère de temps, Gomoku à l'aveugle,
Wall Go, Pelouse, Équation Haut-Bas, Gradation. Modes et IA détaillés dans le README.
Règles adaptées pour mobile (ex. Pelouse sur 14×14 à 2 joueurs, Enchère de temps avec 3 min et 9 manches, Hit Stay limite = 15 + d8).

45 tests passent ; build OK ; chaque jeu essayé au format téléphone.

## Points connus

- Installation sur le téléphone : le navigateur utilisé est Opera (option dans ⋮ > Ajouter… > Écran d'accueil). Sur Xiaomi, il peut falloir autoriser les raccourcis sur l'écran d'accueil pour le navigateur. Chrome propose « Installer l'application ».
- Pelouse : seuls les bonus « échange » et « pierre » existent (le bonus « vol » de l'émission n'est pas repris).
- Les vidéos des règles ne sont pas mises en cache hors ligne (le service worker les laisse au navigateur, à cause des requêtes par morceaux).
- La voix off est synthétique (MBROLA) : les voix neuronales n'étaient pas téléchargeables dans l'environnement de Claude.
- Certaines règles sont des adaptations non vérifiées sur les épisodes (marquées « à caler » dans l'étude : Gradation, Hit Stay, Équation Haut-Bas).

## Premier puzzle solo : carré magique 7×7

Dossier `src/games/carre/` (saison 3, épreuve secrète). L'étude ne donne que la taille et la somme (175).

- Vérifié sur des pages web, pas sur l'épisode : les diagonales comptent, et le 1 est imposé en haut au milieu.
- Supposé, à caler : pas de limite de temps (chrono affiché seulement ; l'épreuve semble durer 1 h), nombre d'essais illimité,
  totaux affichés en direct, victoire détectée automatiquement.
- Ajouté pour l'appli : Facile (12 cases à trouver) et Normal (environ 20) partent d'une grille en partie remplie, à solution unique,
  avec des indices. Diable reprend l'épreuve : seul le 1 est donné, sans indice, et tout carré magique juste est accepté.

## Idées préparées mais non appliquées

- **APK Android** : prévu via Capacitor 7 (`appId` `fr.adriendeverin.epreuves`), construit par un workflow GitHub Actions (`npx cap add android`, `./gradlew assembleDebug`, Java 21),
  publié dans les Releases (`releases/latest/download/epreuves.apk`), avec une clé de signature fixe pour pouvoir mettre à jour sans désinstaller.
  Abandonné car l'installation web a suffi ; à reprendre si besoin de partager l'appli.

## Suite prévue

1. Autres puzzles solo (balance, tour du cavalier) et mode campagne « 7 jours » (pièces, prison).
2. Vidéos des règles pour les 9 nouveaux jeux (seuls les 4 premiers en ont ; les autres affichent le texte).
3. Duo en ligne et classements.

Décision : écarter tout jeu fondé sur la langue (coréenne dans l'émission). « Mot caché » a été abandonné pour cette raison.

Les règles détaillées de chaque jeu à venir sont dans l'étude de départ (lien plus haut).

## Façon de travailler

- Un retour = une issue GitHub (modèle « Retour ») avec le rapport de partie ; le rapport devient un test avant la correction.
- Avant chaque push : `npm test` et `npm run build`.
- Claude, dans l'appli claude.ai, pouvait écrire les fichiers du dossier mais pas lancer git : avec Claude Code sur le PC, les commits et pushs peuvent être faits directement.
