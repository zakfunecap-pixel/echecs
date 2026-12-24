// Adversaires inventés pour l'appli : un niveau, une façon de jouer, une phrase. Voir opponent.js pour le style.
import { t } from '../i18n.js';

/** `level` : de 1 à 20, voir opponent.js. */
export const CHARACTERS = {
  ilyas: {
    name: t`Petit Ilyas`,
    face: '🧒🏽',
    color: '#ffd27a',
    level: 2,
    style: 'greedy',
    text: t`Huit ans. Mange tout ce qui passe.`,
  },
  zahra: {
    name: t`Khalti Zahra`,
    face: '🫖',
    color: '#f3b6c0',
    level: 5,
    style: 'cautious',
    text: t`Joue tranquille, entre deux verres de thé.`,
  },
  taxi: {
    name: t`Moul Taxi`,
    face: '🚕',
    color: '#f6a58a',
    level: 8,
    style: 'attack',
    text: t`Fonce sur ton roi, sans clignotant.`,
  },
  driss: {
    name: t`Si Driss`,
    face: '☕',
    color: '#d8c3a5',
    level: 11,
    style: 'greedy',
    text: t`Le roi du café du coin. Ton niveau.`,
  },
  nadia: {
    name: t`Maître Nadia`,
    face: '⚖️',
    color: '#b9d6f2',
    level: 13,
    style: 'tricky',
    text: t`Avocate. Chaque coup cache un piège.`,
  },
  prof: {
    name: t`Le prof de maths`,
    face: '📐',
    color: '#bfe3c0',
    level: 15,
    style: 'cautious',
    text: t`Ne donne rien, jamais.`,
  },
  anouar: {
    name: t`Anouar le champion`,
    face: '🏆',
    color: '#d9c8f7',
    level: 17,
    style: 'attack',
    text: t`Champion du quartier, trois ans de suite.`,
  },
  machine: {
    name: t`La Machine`,
    face: '🤖',
    color: '#c9ced6',
    level: 20,
    style: '',
    text: t`Aucune pitié.`,
  },
};

const other = (color) => (color === 'w' ? 'b' : 'w');

const PIECES = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

/** Rangée du fond mélangée, la même pour les deux camps, avec des fous de couleurs opposées. */
export function shuffledStart(random = Math.random) {
  let row;
  do {
    row = [...PIECES];
    for (let i = row.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [row[i], row[j]] = [row[j], row[i]];
    }
  } while ((row.indexOf('b') + row.lastIndexOf('b')) % 2 === 0 || row.join('') === PIECES.join(''));
  const line = row.join('');
  return `${line}/pppppppp/8/8/8/8/PPPPPPPP/${line.toUpperCase()} w - - 0 1`;
}

/**
 * Sortes de parties. `start(side)` : position de départ, où `side` est le camp de l'utilisateur ; sans elle, la
 * position habituelle.
 */
export const RULES = {
  normale: { name: t`Normale`, text: t`Une partie comme les autres.` },
  'sans-dame': {
    name: t`Sans sa dame`,
    text: t`L’ordinateur commence sans sa dame. À toi d’en profiter.`,
    start: (side) =>
      other(side) === 'b'
        ? 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
        : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1',
  },
  melange: {
    name: t`Mélangée`,
    text: t`Les pièces du fond sont mélangées, sans roque : plus d’ouverture par cœur, il faut réfléchir.`,
    start: () => shuffledStart(),
  },
  pions: {
    name: t`Guerre des pions`,
    text: t`Huit pions et un roi chacun. Le premier qui amène un pion au bout gagne.`,
    start: () => '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1',
  },
};
