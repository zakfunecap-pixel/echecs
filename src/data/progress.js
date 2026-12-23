// Révisions espacées : ce qui est su revient de plus en plus tard, ce qui est raté revient vite.
//
// Une même mécanique sert aux exercices (« exo/… »), aux variantes d'ouverture (« ouv/… ») et aux
// leçons (« lecon/… »). Clé de stockage : « rev/ » suivi de l'identifiant.
import { recordActivity } from './activity.js';
import { emit } from '../state.js';
import { storage } from './storage.js';

const DAY = 24 * 3600_000;
const INTERVALS = [1, 3, 7, 16, 35]; // jours d'attente après chaque réussite

/** Niveau à partir duquel on considère que c'est su (trois réussites espacées). */
export const KNOWN_LEVEL = 3;

/** @type {Map<string, {level: number, due: number, tries: number, last: number}>} */
const reviews = new Map();

export async function loadProgress() {
  for (const [id, review] of await storage.all('rev/')) reviews.set(id, review);
}

/** @returns {{level: number, due: number, tries: number, last: number}} niveau 0 si jamais travaillé */
export const reviewOf = (id) => reviews.get(id) || { level: 0, due: 0, tries: 0, last: 0 };

export const isKnown = (id) => reviewOf(id).level >= KNOWN_LEVEL;
export const isDue = (id, now = Date.now()) => reviewOf(id).due <= now;

/** Prochain état d'une révision. Réviser en avance ne fait pas monter de niveau. */
export function nextReview(review, success, now) {
  const isEarly = review.tries > 0 && now < review.due;
  if (success && isEarly) return { ...review, tries: review.tries + 1, last: now };
  const level = success ? Math.min(review.level + 1, INTERVALS.length) : Math.max(0, review.level - 1);
  const days = success ? INTERVALS[level - 1] : 0;
  return { level, due: now + days * DAY, tries: review.tries + 1, last: now };
}

export function recordReview(id, success) {
  recordActivity();
  const review = nextReview(reviewOf(id), success, Date.now());
  reviews.set(id, review);
  storage.set(`rev/${id}`, review);
  emit('progressMade', id);
}

/**
 * Prochaine série à travailler : d'abord ce qui est à réviser, puis le nouveau, puis le reste.
 * L'ordre d'origine est gardé à l'intérieur de chaque groupe.
 */
export function sortForPractice(items, idOf, now = Date.now()) {
  const rank = (item) => {
    const review = reviewOf(idOf(item));
    if (review.tries && review.due <= now) return 0;
    return review.tries ? 2 : 1;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

const RETRY_DELAY = 12 * 3600_000; // un exercice raté revient dans une autre séance, pas tout de suite

/** Un exercice réussi une fois est fait : il n'est plus proposé. */
export const isDone = (id) => reviewOf(id).level > 0;

/**
 * Exercices à proposer : jamais ceux déjà réussis, et ceux ratés seulement plus tard. Les nouveaux
 * passent d'abord, avec un tiers au plus d'exercices à refaire s'il reste assez de nouveaux.
 */
export function pickFresh(items, count, now = Date.now()) {
  const fresh = items.filter(({ id }) => !reviewOf(id).tries);
  const failed = items
    .filter(({ id }) => reviewOf(id).tries && !isDone(id) && now - reviewOf(id).last >= RETRY_DELAY)
    .sort((a, b) => reviewOf(a.id).last - reviewOf(b.id).last);
  const again = failed.slice(0, Math.max(Math.floor(count / 3), count - fresh.length));
  return [...fresh.slice(0, count - again.length), ...again];
}

/** Identifiants déjà essayés qui commencent par `prefix`, sans ce préfixe. */
export const triedIds = (prefix) =>
  [...reviews.keys()].filter((id) => id.startsWith(prefix)).map((id) => id.slice(prefix.length));

/** Nombre d'exercices sus dont l'identifiant commence par `prefix`. */
export const knownCount = (prefix) =>
  [...reviews.keys()].filter((id) => id.startsWith(prefix) && isKnown(id)).length;
