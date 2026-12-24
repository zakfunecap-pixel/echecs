// Niveau de l'utilisateur dans l'appli : il monte avec le travail fait, jamais il ne redescend.
import { t } from '../i18n.js';

/** Points gagnés pour chaque chose faite. */
export const XP = { exercice: 10, probleme: 10, jeu: 15, partie: 40 };

/** Points pour passer du niveau n au suivant : 100, 200, 300… */
const STEP = 100;

const GRADES = [
  { from: 1, piece: 'p', name: t`Pion` },
  { from: 5, piece: 'n', name: t`Cavalier` },
  { from: 10, piece: 'b', name: t`Fou` },
  { from: 15, piece: 'r', name: t`Tour` },
  { from: 20, piece: 'q', name: t`Dame` },
  { from: 30, piece: 'k', name: t`Roi` },
];

/** @returns {{level: number, xp: number, left: number, share: number, grade: {piece: string, name: string}, next: ?object}} */
export function levelOf(xp) {
  let level = 1;
  let start = 0;
  while (xp >= start + level * STEP) start += level++ * STEP;
  const size = level * STEP;
  return {
    level,
    xp,
    left: start + size - xp,
    share: (xp - start) / size,
    grade: GRADES.findLast(({ from }) => level >= from),
    next: GRADES.find(({ from }) => level < from) || null,
  };
}
