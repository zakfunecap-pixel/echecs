// Score et historique des problèmes, gardés sur l'appareil sous la clé « problemes ».
import { rate } from '../chess/problems.js';
import { recordActivity } from './activity.js';
import { storage } from './storage.js';

const KEPT_MISSED = 60;

/**
 * { rating, best, count, solved, streak, bestStreak,
 *   history: [{ time, value }]   dernier score de chaque jour
 *   themes: { <thème>: [réussis, tentés] }
 *   missed: [{ id, pack }]       à refaire, les plus récents d'abord
 *   seen: [identifiants]
 *   daily: { id, pack, isSolved, time }   dernier problème du jour
 *   path: { <étape>: étoiles }   parcours
 *   current: { id, pack, theme } problème commencé, pas encore répondu }
 */
let record = null;

export async function loadRecord(startRating) {
  record ||= (await storage.get('problemes')) || {
    rating: startRating,
    best: 0,
    count: 0,
    solved: 0,
    streak: 0,
    bestStreak: 0,
    history: [],
    themes: {},
    missed: [],
    seen: [],
  };
  return record;
}

/** Problème du jour, une fois répondu. */
export function recordDaily({ id, pack }, isSolved, now = Date.now()) {
  record.daily = { id, pack, isSolved, time: now };
  save();
}

/** Étape du parcours finie : le meilleur résultat reste. */
export function recordStage(number, stars) {
  record.path = { ...record.path, [number]: Math.max(stars, record.path?.[number] || 0) };
  save();
}

const save = () => storage.set('problemes', record);
const isSameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

/** Retient le problème affiché : fermer l'appli ne le fait pas perdre. */
export function keepCurrent({ id, pack }, theme) {
  record.current = { id, pack, theme };
  save();
}

/**
 * Enregistre un problème.
 * @param {object} problem
 * @param {{isSolved: boolean, isHelped: boolean, isReplay: boolean}} result
 * @returns {number} points gagnés ou perdus
 */
export function recordProblem(problem, { isSolved, isHelped, isReplay }, now = Date.now()) {
  recordActivity('probleme', isSolved && !isHelped ? 5 : 0, now);
  const { id, pack, rating: difficulty, themes } = problem;
  record.missed = record.missed.filter((item) => item.id !== id);
  if (record.current?.id === id) record.current = null;
  if (!isSolved || isHelped) record.missed = [{ id, pack }, ...record.missed].slice(0, KEPT_MISSED);
  if (isReplay) {
    save();
    return 0;
  }
  const before = record.rating;
  // Réussi avec un indice : ni gain ni perte.
  if (!isSolved || !isHelped) record.rating = rate(before, difficulty, isSolved, record.count);
  record.count++;
  record.seen.push(id);
  const isClean = isSolved && !isHelped;
  record.solved += Number(isClean);
  record.streak = isClean ? record.streak + 1 : 0;
  record.bestStreak = Math.max(record.bestStreak, record.streak);
  record.best = Math.max(record.best, record.rating);
  for (const theme of themes) {
    const [solved, tried] = record.themes[theme] || [0, 0];
    record.themes[theme] = [solved + Number(isClean), tried + 1];
  }
  if (record.history.length && isSameDay(record.history.at(-1).time, now)) record.history.pop();
  record.history.push({ time: now, value: record.rating });
  save();
  return record.rating - before;
}
