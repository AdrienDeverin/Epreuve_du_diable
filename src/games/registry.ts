// Liste des jeux de l'appli. Pour ajouter un jeu : créer son dossier dans src/games/
// (rules.ts, ai.ts, View.tsx, rules.test.ts) puis l'ajouter ici.
import type { ComponentType } from 'react';
import type { GameInfo, GameSettings } from '../core/types';
import { FeuView } from './feu/View';
import { HexagoneView } from './hexagone/View';
import { MoulinView } from './moulin/View';
import { UniqueView } from './unique/View';

export type GameEntry = GameInfo & { View: ComponentType<{ settings: GameSettings; onRestart: () => void }> };

export const GAMES: GameEntry[] = [
  {
    id: 'feu',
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
];
