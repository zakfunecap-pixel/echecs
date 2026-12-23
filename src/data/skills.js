// Les failles de l'utilisateur, vues comme des compétences : chaque exercice réussi pour la première fois
// rapproche d'une étoile. Les étoiles disent le travail fait ; la tendance, elle, vient des vraies parties.
//
// Gardé sous la clé « competences » : { pieces: 12, … }, exercices réussis par compétence.
import { GROUP_NAME } from '../chess/mistakes.js';
import { t } from '../i18n.js';
import { isDone } from './progress.js';
import { storage } from './storage.js';

/** Exercices réussis pour une, deux, puis trois étoiles. */
export const STARS = [5, 20, 50];

/** Mêmes clés que les groupes d'erreurs, voir mistakes.js, plus les menaces cachées. */
export const SKILL_NAME = {
  pieces: GROUP_NAME.pieces,
  tactique: GROUP_NAME.tactique,
  mat: GROUP_NAME.mat,
  occasion: GROUP_NAME.occasion,
  menaces: t`Menaces cachées`,
};

let points = null; // null tant que rien n'a été lu

export async function loadSkills() {
  points = (await storage.get('competences')) || null;
}

/** Première ouverture : les fautes déjà corrigées comptent. */
export function seedSkills(errors) {
  if (points) return;
  points = {};
  for (const { game, ply, group } of errors) {
    if (SKILL_NAME[group] && isDone(`exo/${game.id}-${ply}`)) points[group] = (points[group] || 0) + 1;
  }
  storage.set('competences', points);
}

const starsFor = (count) => STARS.filter((needed) => count >= needed).length;

/** @returns {{stars: number, left: number, share: number}} left : exercices avant la prochaine étoile */
export function skillLevel(skill) {
  const count = points?.[skill] || 0;
  const stars = starsFor(count);
  const [from, to] = [STARS[stars - 1] || 0, STARS[stars]];
  return { stars, left: to ? to - count : 0, share: to ? (count - from) / (to - from) : 1 };
}

/**
 * Un exercice réussi du premier coup, pour la première fois.
 * @returns {number} l'étoile gagnée (1 à 3), ou 0
 */
export function addPoint(skill) {
  if (!SKILL_NAME[skill]) return 0;
  points ||= {};
  const before = starsFor(points[skill] || 0);
  points[skill] = (points[skill] || 0) + 1;
  storage.set('competences', points);
  const after = starsFor(points[skill]);
  return after > before ? after : 0;
}

/** « ★★☆ » */
export const starsHtml = (stars) =>
  `<span class="stars" role="img" aria-label="${t`${stars} étoiles sur ${STARS.length}`}">${STARS.map((_, i) => `<i${i < stars ? ' class="on"' : ''}>★</i>`).join('')}</span>`;
