// Préparation des séances d'entraînement : choisit les exercices et les range dans le bon ordre.
//
// Un exercice est de l'un des deux types :
//   { kind: 'puzzle', id, fen, side, prompt, line?, needsMate?, error? }  trouver le bon coup
//   { kind: 'line', id, openingId, line }                                 réciter une variante
import { PUZZLES_URL } from '../config.js';
import { isKnown, sortForPractice } from '../data/progress.js';
import { insights, openingsToLearn } from '../insights.js';
import { plies } from './analysis.js';
import { GROUP_NAME } from './mistakes.js';
import { linesOf, OPENINGS } from './openings.js';
import { LESSONS, PROMPTS } from './themes.js';

const SIZE = 8;

let puzzles = null;
async function loadPuzzles() {
  puzzles ||= await (await fetch(PUZZLES_URL)).json();
  return puzzles;
}

const pick = (items, count) => sortForPractice(items, (item) => item.id).slice(0, count);

/** Exercices de tactique d'une leçon, du plus facile au plus difficile. */
async function lessonItems(lessonId) {
  const themes = LESSONS[lessonId].puzzles || [];
  return (await loadPuzzles())
    .filter((puzzle) => themes.includes(puzzle.theme))
    .map(({ id, theme, fen, line }) => ({
      kind: 'puzzle',
      id: `exo/${id}`,
      fen,
      side: fen.split(' ')[1],
      prompt: PROMPTS[theme],
      line,
      needsMate: /^mat-/.test(theme),
    }));
}

/** Positions des fautes de l'utilisateur, juste avant l'erreur. */
async function errorItems(group) {
  const { errors } = await insights();
  return errors
    .filter((error) => error.group === group)
    .map((error) => ({
      kind: 'puzzle',
      id: `exo/${error.game.id}-${error.ply}`,
      fen: plies(error.game)[error.ply - 1].before,
      side: error.game.side,
      prompt: `Dans cette partie contre ${error.game.opp}, il y avait mieux à jouer ici. Trouve un bon coup.`,
      error,
    }));
}

const openingItems = (openingId) =>
  linesOf(openingId).map((line) => ({ kind: 'line', id: `ouv/${line.id}`, openingId, line }));

/** Séance du jour : une ouverture par couleur, des fautes personnelles, puis de la tactique. */
async function dailyItems() {
  const info = await insights();
  const openings = openingsToLearn(info).filter((choice) => choice.reason !== 'new');
  const lines = openings.flatMap((choice) => pick(openingItems(choice.id), 1));
  const group = info.advice || 'pieces';
  const errors = pick(await errorItems(group), 3);
  const lessons = Object.keys(LESSONS)
    .filter((id) => LESSONS[id].puzzles)
    .sort((a, b) => (LESSONS[b].group === group) - (LESSONS[a].group === group));
  const lesson = lessons.find((id) => !isKnown(`lecon/${id}`)) || lessons[0];
  return [...lines, ...errors, ...pick(await lessonItems(lesson), 4)];
}

/**
 * @param {string} source « jour », « erreurs-<groupe> », « lecon-<leçon> » ou « ouverture-<ouverture> »
 * @returns {Promise<{title: string, items: object[], lessonId?: string}|null>} null si la source n'existe pas
 */
export async function createSession(source) {
  const [, type, key] = source.match(/^(jour|erreurs|lecon|ouverture)-?(.*)$/) || [];
  if (type === 'jour') return { title: 'Séance du jour', items: await dailyItems() };
  if (type === 'erreurs' && GROUP_NAME[key]) {
    return { title: 'Mes propres fautes', items: pick(await errorItems(key), SIZE) };
  }
  if (type === 'lecon' && LESSONS[key]) {
    return { title: LESSONS[key].name, items: pick(await lessonItems(key), SIZE), lessonId: key };
  }
  if (type === 'ouverture' && OPENINGS[key]) {
    return { title: OPENINGS[key].name, items: pick(openingItems(key), SIZE) };
  }
  return null;
}
