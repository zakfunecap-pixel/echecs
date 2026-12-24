// Régularité et expérience, gardées sur l'appareil.
//
//   activite  { « 2026-12-22 » : nombre d'exercices }
//   jour      { day, exercice, probleme, jeu, partie } : ce qui est fait aujourd'hui, pour le programme du jour
//   xp        points d'expérience, voir level.js
import { emit } from '../state.js';
import { levelOf, XP } from './level.js';
import { storage } from './storage.js';

/** Exercices à faire dans la journée pour remplir l'objectif. */
export const DAILY_GOAL = 10;
const DAY = 24 * 3600_000;

let days = {};
let today = {};
let xp = 0;

const dayKey = (time) => {
  const date = new Date(time);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};
/** Midi : évite les surprises aux changements d'heure. */
const noon = (time) => new Date(time).setHours(12, 0, 0, 0);

export async function loadActivity() {
  days = (await storage.get('activite')) || {};
  today = (await storage.get('jour')) || {};
  // Première ouverture de cette version : les exercices déjà faits comptent.
  xp = (await storage.get('xp')) ?? Object.values(days).reduce((sum, count) => sum + count * XP.exercice, 0);
}

/**
 * @param {'exercice'|'probleme'|'jeu'|'partie'} kind
 * @param {number} [bonus] points en plus, pour un bon score
 */
export function recordActivity(kind = 'exercice', bonus = 0, now = Date.now()) {
  const key = dayKey(now);
  days[key] = (days[key] || 0) + 1;
  storage.set('activite', days);
  if (today.day !== key) today = { day: key };
  today[kind] = (today[kind] || 0) + 1;
  storage.set('jour', today);
  const before = levelOf(xp).level;
  xp += XP[kind] + bonus;
  storage.set('xp', xp);
  const { level } = levelOf(xp);
  if (level > before) emit('levelUp', { level });
}

export const experience = () => levelOf(xp);

/** Fait aujourd'hui, par sorte ; sans sorte, tous les exercices. */
export const doneToday = (kind = '', now = Date.now()) => {
  const key = dayKey(now);
  if (kind) return today.day === key ? today[kind] || 0 : 0;
  return days[key] || 0;
};

export const totalDone = () => Object.values(days).reduce((sum, count) => sum + count, 0);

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

/** Plus longue série de jours d'affilée. */
export const bestStreak = () =>
  Math.max(0, ...Object.keys(days).map((day) => streakOf(days, new Date(`${day}T12:00`))));
