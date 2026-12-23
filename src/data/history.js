// Remplissage tranquille, une fois les nouvelles parties lues : l'historique de l'utilisateur, puis les
// parties récentes de ses adversaires les plus fréquents.
//
// Une seule requête toutes les 30 s, seulement quand l'appli est à l'écran. Un mois terminé n'est lu
// qu'une fois. Au moindre refus de chess.com, tout s'arrête (voir chesscom.js).
import { firstMonth, player } from './player.js';
import { RIVALS, SYNC } from '../config.js';
import { parseGame } from '../chess/analysis.js';
import { byDate, emit, games, rivalGames } from '../state.js';
import { loadMonth, monthKey } from './chesscom.js';
import { addGame } from './collection.js';
import { storage } from './storage.js';

let timer = 0;

/** Tous les mois de l'historique, du plus récent au plus ancien, sans le mois en cours. */
export function pastMonths(now = new Date()) {
  const months = [];
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const start = firstMonth(now);
  const first = Date.UTC(start.getFullYear(), start.getMonth(), 1);
  for (; month >= first; month.setUTCMonth(month.getUTCMonth() - 1)) months.push(monthKey(month));
  return months;
}

/** Adversaires triés du plus joué au moins joué : [pseudo, parties]. */
export function opponents(list = [...games.values()]) {
  const byName = new Map();
  for (const game of list) byName.set(game.opp, [...(byName.get(game.opp) || []), game]);
  return [...byName].sort((a, b) => b[1].length - a[1].length || b[1][0].end - a[1][0].end);
}

/** Pseudos des adversaires suivis. */
export const followedRivals = () =>
  opponents()
    .slice(0, RIVALS.count)
    .filter(([, list]) => list.length >= RIVALS.minimumGames)
    .map(([name]) => name);

/** @returns {Promise<{done: number, total: number}>} mois d'historique déjà lus */
export async function historyProgress() {
  const months = pastMonths();
  const stored = new Set((await storage.all('mois/')).map(([month]) => month));
  return { done: months.filter((month) => stored.has(month)).length, total: months.length };
}

const rivalKey = (name, month) => `joueur/${name}/${month}`;

/** Prochaine requête utile, ou null si tout est à jour. */
async function nextTask(now = new Date()) {
  const current = monthKey(now);
  const [previous] = pastMonths(now);
  for (const name of followedRivals()) {
    const copy = await storage.get(rivalKey(name, current));
    if (!copy || now - copy.at > SYNC.rivalMaxAge) return { name, month: current };
    const isShort = copy.pgns.length < RIVALS.keptGames / 2;
    if (isShort && !(await storage.get(rivalKey(name, previous)))) return { name, month: previous };
  }
  for (const month of pastMonths(now)) {
    if (!(await storage.get(`mois/${month}`))) return { month };
  }
  return null;
}

async function runNext() {
  if (document.hidden) return;
  const task = await nextTask();
  if (!task) return;
  try {
    if (task.name) {
      await loadMonth(task.name, task.month, rivalKey(task.name, task.month));
      await loadRival(task.name);
      emit('rivals', task.name);
    } else {
      (await loadMonth(player(), task.month)).forEach(addGame);
      emit('games');
    }
  } catch {
    return; // refus ou réseau absent : nouvel essai au prochain retour dans l'appli
  }
  timer = setTimeout(runNext, SYNC.fillDelay);
}

/** Lance le remplissage, s'il ne tourne pas déjà. */
export function fillHistory() {
  if (timer) return;
  timer = setTimeout(runNext, SYNC.fillDelay / 6);
}

export function stopFilling() {
  clearTimeout(timer);
  timer = 0;
}

/** Relit sur l'appareil les parties d'un adversaire contre d'autres joueurs. */
async function loadRival(name) {
  const months = await storage.all(`joueur/${name}/`);
  const list = months
    .flatMap(([, { pgns }]) => pgns)
    .map((pgn) => parseGame(pgn, name))
    .filter((game) => game && game.opp.toLowerCase() !== player().toLowerCase())
    .sort(byDate)
    .slice(0, RIVALS.keptGames);
  rivalGames.set(name, list);
}

export async function loadRivals() {
  for (const name of followedRivals()) await loadRival(name);
}

/** Efface les parties d'adversaires qui ne servent plus : joueurs qu'on ne suit plus et mois anciens. */
export async function forgetOldRivals(now = new Date()) {
  const followed = followedRivals();
  if (!followed.length) return; // les parties de l'utilisateur ne sont peut-être pas encore lues
  const kept = [monthKey(now), pastMonths(now)[0]];
  const useful = new Set(followed.flatMap((name) => kept.map((month) => rivalKey(name, month))));
  for (const key of await storage.keys('joueur/')) if (!useful.has(key)) storage.remove(key);
}
