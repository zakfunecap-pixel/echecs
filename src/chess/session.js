// Préparation des séances d'entraînement : choisit les exercices et les range dans le bon ordre.
//
// Un exercice est de l'un des deux types :
//   { kind: 'puzzle', id, fen, side, prompt, line?, needsMate?, error? }  trouver le bon coup
//   { kind: 'line', id, openingId, line }                                 réciter une variante
import { PUZZLES_URL } from '../config.js';
import { isKnown, sortForPractice } from '../data/progress.js';
import { insights, openingsToLearn, positionsToDefend } from '../insights.js';
import { french, plies } from './analysis.js';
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

/** Positions d'ouverture rencontrées souvent : il faut trouver une bonne réponse. */
const defenceItem = ({ key, fen, side, text, count, elsewhere, opponent, habit }) => ({
  kind: 'puzzle',
  id: `def/${key}`,
  fen,
  side,
  prompt:
    `${text}. ` +
    (count > 1
      ? `Tu as eu cette position ${count} fois${opponent && `, surtout contre ${opponent}`}. `
      : `Tes adversaires jouent souvent comme ça (${count + elsewhere} fois). `) +
    'Trouve une bonne réponse.',
  epilogue: habit && `D'habitude, tu joues ${french(habit)} ici.`,
});

const openingItems = (openingId) =>
  linesOf(openingId).map((line) => ({ kind: 'line', id: `ouv/${line.id}`, openingId, line }));

/** Séance du jour : une ouverture par couleur, des fautes personnelles, de la défense, puis de la tactique. */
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
  const costly = (await positionsToDefend()).filter(({ cost }) => cost > 0).map(defenceItem);
  return [...lines, ...errors, ...pick(costly, 2), ...pick(await lessonItems(lesson), 3)];
}

/**
 * @param {string} source « jour », « erreurs-<groupe> », « lecon-<leçon> », « ouverture-<ouverture> »,
 *   « defense », « defense-<pseudo> » ou « position-<position> »
 * @returns {Promise<{title: string, items: object[], lessonId?: string}|null>} null si la source n'existe pas
 */
export async function createSession(source) {
  const [, type, key] = source.match(/^(jour|erreurs|lecon|ouverture|defense|position)-?(.*)$/) || [];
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
  if (type === 'defense') {
    const name = decodeURIComponent(key);
    const items = (await positionsToDefend(name)).map(defenceItem);
    return { title: name ? `Me défendre contre ${name}` : 'Me défendre', items: pick(items, SIZE) };
  }
  if (type === 'position') {
    const wanted = decodeURIComponent(key);
    const items = (await positionsToDefend()).filter((position) => position.key === wanted).map(defenceItem);
    return { title: 'Me défendre', items };
  }
  return null;
}
