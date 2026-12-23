// Liste des jeux de l'appli. Pour ajouter un jeu : créer son dossier dans src/games/
// (rules.ts, ai.ts, View.tsx, rules.test.ts) puis l'ajouter ici.
import type { ComponentType } from 'react';
import type { GameInfo, GameSettings } from '../core/types';
import { FeuView } from './feu/View';
import { HexagoneView } from './hexagone/View';
import { MoulinView } from './moulin/View';
import { UniqueView } from './unique/View';
import { BaghChalView } from './baghchal/View';
import { HitStayView } from './hitstay/View';
import { EnchereView } from './enchere/View';
import { GomokuView } from './gomoku/View';
import { WallGoView } from './wallgo/View';
import { PelouseView } from './pelouse/View';
import { EquationView } from './equation/View';
import { GradationView } from './gradation/View';
import { CarreView } from './carre/View';

export type GameEntry = GameInfo & { View: ComponentType<{ settings: GameSettings; onRestart: () => void }> };

export const GAMES: GameEntry[] = [
  {
    id: 'feu',
    video: './videos/regles-feu.mp4',
    name: "Feu tricolore d'équations",
    origin: 'Saison 3 · finale',
    pitch: 'Devine une équation cachée grâce aux couleurs.',
    modes: [{ id: 'ia', label: "Duel contre l'IA" }, { id: 'solo', label: 'Solo' }],
    rules: [
      'Une équation de 8 caractères est cachée, par exemple 12+35=47.',
      'Propose une équation juste : chaque case devient verte (bien placée), jaune (présente ailleurs) ou grise (absente).',
      "En duel, tu choisis aussi une équation que l'IA doit trouver. Le premier qui trouve gagne.",
    ],
    View: FeuView,
  },
  {
    id: 'hexagone',
    video: './videos/regles-hexagone.mp4',
    name: 'Hexagone',
    origin: 'Saison 1 · finale',
    pitch: 'Mémorise 19 nombres, puis retrouve les bonnes sommes.',
    modes: [{ id: 'ia', label: "Contre l'IA" }, { id: 'solo', label: 'Entraînement' }],
    rules: [
      '19 cases portent un nombre de 1 à 20. Tu as 60 secondes pour les mémoriser, puis ils sont cachés.',
      'À chaque manche, une cible apparaît : touche 3 cases voisines et alignées dont la somme fait la cible.',
      'Bonne réponse : +1. Mauvaise réponse : −1 et tu ne peux plus répondre à cette manche. 10 manches.',
    ],
    View: HexagoneView,
  },
  {
    id: 'moulin',
    video: './videos/regles-moulin.mp4',
    name: 'Moulin',
    origin: 'Saison 1 · finale',
    pitch: 'Le classique : aligne 3 pions pour capturer.',
    modes: [{ id: 'ia', label: "Contre l'IA" }, { id: 'duo', label: 'Duo (même téléphone)' }],
    rules: [
      'Chacun pose ses 9 pions à tour de rôle, puis les déplace vers un point voisin libre.',
      'Aligner 3 pions forme un moulin : tu retires un pion adverse (hors moulin si possible).',
      "Avec 3 pions seulement, tu peux sauter n'importe où. Moins de 3 pions ou plus de coup possible : défaite.",
    ],
    View: MoulinView,
  },
  {
    id: 'unique',
    video: './videos/regles-unique.mp4',
    name: 'Plus petit nombre unique',
    origin: 'Saison 2 · prison',
    pitch: 'Joue petit… mais seul. Contre 4 bots.',
    modes: [{ id: 'ia', label: 'Contre 4 bots' }],
    rules: [
      'Chaque manche, tout le monde pose en secret une carte de 1 à 8.',
      'Le plus petit nombre posé par une seule personne gagne la manche.',
      'Une carte jouée ne revient qu’une fois les 8 utilisées. Après 16 manches, le moins de victoires est éliminé.',
    ],
    View: UniqueView,
  },

  {
    id: 'baghchal',
    name: 'Bagh-Chal',
    origin: 'Saison 2 · finale',
    pitch: '4 tigres contre 20 chèvres : encercle ou dévore.',
    modes: [{ id: 'ia', label: 'Chèvres vs IA', ai: true }, { id: 'solo', label: 'Tigres vs IA', ai: true }, { id: 'duo', label: 'Duo' }],
    rules: [
      'Plateau de 5×5 points. Les 4 tigres partent des coins ; les 20 chèvres sont posées une par une, puis se déplacent.',
      'On se déplace d’un point le long d’une ligne. Un tigre capture en sautant par-dessus une chèvre vers un point libre.',
      'Les tigres gagnent après 5 captures. Les chèvres gagnent si plus aucun tigre ne peut bouger.',
    ],
    View: BaghChalView,
  },
  {
    id: 'hitstay',
    name: 'Hit, Stay',
    origin: 'Saison 3 · demi-finale',
    pitch: 'Approche la limite du dé sans la dépasser.',
    modes: [{ id: 'ia', label: 'Contre 2 bots', ai: true }, { id: 'duo', label: 'Duo + 1 bot', ai: true }],
    rules: [
      'À chaque manche, un dé à 8 faces fixe la limite : 15 + le dé (de 16 à 23). Chacun paie 1 jeton et reçoit une carte de 1 à 10.',
      'Tu peux miser jusqu’à 3 jetons de plus, puis, à ton tour : Hit (une carte de plus) ou Stay (tu t’arrêtes).',
      'Le plus proche de la limite sans la dépasser remporte le pot. 8 manches ; le plus riche gagne.',
    ],
    View: HitStayView,
  },
  {
    id: 'enchere',
    name: 'Enchère de temps',
    origin: 'Saison 2 · prison',
    pitch: 'Tiens le bouton plus longtemps que les autres… mais pas trop.',
    modes: [{ id: 'ia', label: 'Contre 2 bots', ai: true }, { id: 'duo', label: 'Duo + 1 bot', ai: true }],
    rules: [
      'Chacun a une réserve secrète de 3 minutes.',
      'À chaque manche, tout le monde garde le doigt appuyé, puis lâche quand il veut. Le temps tenu est retiré de la réserve, même si on perd.',
      'Celui qui a tenu le plus longtemps gagne un jeton. Après 9 manches, le plus de jetons gagne.',
    ],
    View: EnchereView,
  },
  {
    id: 'gomoku',
    name: "Gomoku à l'aveugle",
    origin: 'Saison 1 · épreuve de prison',
    pitch: 'Aligne 5 pierres… dont tu dois te souvenir.',
    modes: [{ id: 'ia', label: "Contre l'IA", ai: true }, { id: 'duo', label: 'Duo (même téléphone)' }],
    rules: [
      'Grille de 11×11. Les deux joueurs posent des pierres de la même couleur : il faut retenir les siennes.',
      'À ton tour, pose une pierre ou annonce « Gomoku » en désignant 5 de tes pierres alignées.',
      'Annonce juste : victoire. Une seule pierre adverse dans la ligne : défaite immédiate.',
    ],
    View: GomokuView,
  },
  {
    id: 'wallgo',
    name: 'Wall Go',
    origin: 'Saisons 2 et 3',
    pitch: 'Déplace, pose un mur, enferme le plus grand territoire.',
    modes: [{ id: 'ia', label: "Contre l'IA", ai: true }, { id: 'duo', label: 'Duo (même téléphone)' }],
    rules: [
      'Plateau de 7×7, 2 pions chacun.',
      'À ton tour : déplace un pion de 0 à 2 cases sans traverser de mur ni de pion, puis pose un mur sur un côté de sa case.',
      'Fin quand chaque zone fermée ne contient les pions que d’un seul joueur. Le plus grand territoire gagne.',
    ],
    View: WallGoView,
  },
  {
    id: 'pelouse',
    name: 'Pelouse',
    origin: 'Saison 1',
    pitch: 'Étends ton gazon pièce par pièce et forme le plus grand carré.',
    modes: [{ id: 'ia', label: "Contre l'IA", ai: true }, { id: 'duo', label: 'Duo (même téléphone)' }],
    rules: [
      'Grille de 14×14. Chacun pose à tour de rôle la pièce suivante d’une file commune (12 pièces chacun), tournée comme il veut.',
      'La pièce doit toucher ton territoire par un côté et ne jamais toucher celui de l’adversaire.',
      'Cases bonus : ⇄ choisir une pièce plus loin dans la file, ▣ poser une pierre qui bloque une case. Le plus grand carré plein gagne.',
    ],
    View: PelouseView,
  },
  {
    id: 'equation',
    name: 'Équation Haut-Bas',
    origin: 'Saison 1 · élimination',
    pitch: 'Avec tes cartes, vise 20, vise 1… ou les deux.',
    modes: [{ id: 'ia', label: 'Contre 2 bots', ai: true }, { id: 'duo', label: 'Duo + 1 bot', ai: true }],
    rules: [
      'Chacun paie 1 jeton, reçoit 3 chiffres (0 à 10) et 3 opérations (+, −, ÷, parfois ×). Une mise, un 4e chiffre, une 2e mise.',
      'Forme une équation avec toutes tes cartes et annonce Haut (viser 20), Bas (viser 1) ou Les deux.',
      'Le plus proche de 20 et le plus proche de 1 se partagent le pot. « Les deux » oblige à gagner des deux côtés.',
    ],
    View: EquationView,
  },
  {
    id: 'gradation',
    name: 'Gradation',
    origin: 'Saison 3 · demi-finale',
    pitch: 'Duel de cubes : la teinte trahit la valeur.',
    modes: [{ id: 'ia', label: "Contre l'IA", ai: true }, { id: 'duo', label: 'Duo (même téléphone)' }],
    rules: [
      'Chacun a 7 cubes de 1 à 7. Teinte visible : clair (1 à 3), moyen (4), foncé (5 à 7).',
      'Le premier joueur pose un cube caché ; l’autre voit sa teinte et répond. Le plus grand gagne la manche, sauf le 1 qui bat le 7.',
      '7 manches par partie, le premier joueur alterne. Match en 2 parties gagnantes.',
    ],
    View: GradationView,
  },
  {
    id: 'carre',
    name: 'Carré magique',
    origin: 'Saison 3 · épreuve secrète',
    pitch: 'Place les nombres de 1 à 49 : toutes les lignes doivent faire 175.',
    modes: [{ id: 'solo', label: 'Solo', ai: true }],
    rules: [
      'Grille de 7×7. Place les nombres de 1 à 49, une seule fois chacun : chaque ligne, chaque colonne et les deux grandes diagonales doivent faire 175.',
      'Touche une case puis un nombre, ou l’inverse. Un nombre déjà posé échange sa place avec celui de la case choisie. Les totaux s’affichent au bord de la grille : vert à 175, rouge si c’est faux.',
      'Facile et Normal : une partie des nombres est donnée, la solution est unique et se trouve par déduction. Un indice révèle la case choisie.',
      'Diable : seul le 1 est donné, en haut au milieu, et il n’y a pas d’indice. Tout carré magique juste est accepté.',
    ],
    View: CarreView,
  },
];
