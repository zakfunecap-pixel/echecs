// Régularité : nombre d'exercices travaillés chaque jour, gardé sur l'appareil sous la clé « activite ».
import { storage } from './storage.js';

/** Exercices à faire dans la journée pour remplir l'objectif. */
export const DAILY_GOAL = 10;
const DAY = 24 * 3600_000;

let days = {}; // { « 2026-12-22 » : nombre d'exercices }

const dayKey = (time) => {
  const date = new Date(time);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};
/** Midi : évite les surprises aux changements d'heure. */
const noon = (time) => new Date(time).setHours(12, 0, 0, 0);

export async function loadActivity() {
  days = (await storage.get('activite')) || {};
}

export function recordActivity(now = Date.now()) {
  const key = dayKey(now);
  days[key] = (days[key] || 0) + 1;
  storage.set('activite', days);
}

export const doneToday = (now = Date.now()) => days[dayKey(now)] || 0;

/** Les sept derniers jours, aujourd'hui en dernier. */
export const lastWeek = (now = Date.now()) =>
  Array.from({ length: 7 }, (_, i) => {
    const time = noon(now) - (6 - i) * DAY;
    return { time, count: days[dayKey(time)] || 0 };
  });

/** Jours d'affilée avec au moins un exercice. La journée en cours ne casse pas la série. */
export function streakOf(activity, now) {
  let time = noon(now);
  if (!activity[dayKey(time)]) time -= DAY;
  let streak = 0;
  for (; activity[dayKey(time)]; time -= DAY) streak++;
  return streak;
}
export const currentStreak = (now = Date.now()) => streakOf(days, now);
