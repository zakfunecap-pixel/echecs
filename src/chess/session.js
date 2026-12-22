// Préparation des séances d'entraînement : choisit les exercices et les range dans le bon ordre.
//
// Un exercice est de l'un des deux types :
//   { kind: 'puzzle', id, fen, side, prompt, line?, needsMate?, error?, played?, history? }  trouver le bon coup
//   { kind: 'line', id, openingId, line }                                 réciter une variante
//   { kind: 'judge', id, fen, side, move, history }                          coup sûr ou gaffe ?
// `played` est le coup de la partie, `history` les coups qui mènent à la position.
import { PUZZLES_URL } from '../config.js';
import { isKnown, reviewOf, sortForPractice } from '../data/progress.js';
import { storage } from '../data/storage.js';
import { insights, openingsToLearn, positionsToDefend } from '../insights.js';
import { analyses, findGame } from '../state.js';
import { plies, review } from './analysis.js';
import { HABITS, habitsFrom } from './habits.js';
import { GROUP_NAME } from './mistakes.js';
import { linesOf, OPENINGS } from './openings.js';
import { pickProblem, risingProblems, toExercise } from './problems.js';
import { LESSONS, PROMPTS } from './themes.js';
import { spoken } from './words.js';

const SIZE = 8;
const PROBLEM_RATING = 1000; // avant le premier passage dans « Problèmes »
const JUDGED = 24; // coups de chaque sorte à trier dans « Coup sûr ou gaffe »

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
async function errorItems(isWanted, count) {
  const { errors } = await insights();
  const items = errors.filter(isWanted).map((error) => ({ id: `exo/${error.game.id}-${error.ply}`, error }));
  return pick(items, count).map(({ id, error }) => ({
    kind: 'puzzle',
    id,
    fen: plies(error.game)[error.ply - 1].before,
    side: error.game.side,
    prompt: `Contre ${error.game.opp}, tu as joué la flèche rouge : grosse erreur. Trouve mieux.`,
    played: plies(error.game)[error.ply - 1],
    history: plies(error.game).slice(0, error.ply - 1),
    error,
  }));
}

/** Fautes commises dans une situation où l'utilisateur se trompe souvent, voir habits.js. */
async function habitItems(key, count) {
  const { matches } = await habitsFrom(await insights());
  return errorItems(({ game, ply }) => matches[key]?.has(`${game.id}-${ply}`), count);
}

/** Toutes les erreurs d'une partie analysée, dans l'ordre où elles sont arrivées. */
function gameItems(gameId) {
  const game = findGame(gameId);
  const analysis = analyses.get(gameId);
  if (!game || !analysis) return [];
  return review(game, plies(game), analysis.evs).errors.map((move) => ({
    kind: 'puzzle',
    id: `exo/${game.id}-${move.i + 1}`,
    fen: move.before,
    side: game.side,
    prompt: `Coup ${move.n} : tu as joué la flèche rouge. Trouve mieux.`,
    played: move,
    history: plies(game).slice(0, move.i),
    error: { game, ply: move.i + 1 },
  }));
}

/** Petit nombre stable tiré d'un texte : mélange sans changer à chaque ouverture. */
const hashOf = (text) => [...text].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7);

/**
 * Coups joués par l'utilisateur, moitié gaffes, moitié coups sans erreur connue. C'est le moteur qui
 * tranche au moment de répondre : un coup sans erreur connue peut quand même être une imprécision.
 */
async function judgeItems(limit = JUDGED) {
  const { errors, recent, pending } = await insights();
  const wrong = errors.filter(({ group }) => ['pieces', 'tactique', 'mat'].includes(group)).slice(0, limit);
  const unknown = new Set(pending.map((game) => game.id));
  const right = recent
    .filter((game) => !unknown.has(game.id))
    .slice(0, wrong.length)
    .map((game) => {
      const bad = new Set(errors.filter((error) => error.game === game).map(({ ply }) => ply - 1));
      const moves = plies(game)
        .map((move, i) => ({ move, i }))
        .filter(({ move, i }) => move.color === game.side && move.n >= 7 && !bad.has(i));
      const chosen = moves[hashOf(game.id) % moves.length];
      return chosen && { game, ply: chosen.i + 1 };
    })
    .filter(Boolean);
  return [...wrong, ...right]
    .map(({ game, ply }) => {
      const move = plies(game)[ply - 1];
      return {
        kind: 'judge',
        id: `sur/${game.id}-${ply}`,
        fen: move.before,
        side: game.side,
        history: plies(game).slice(0, ply - 1),
        move,
        game,
        ply,
      };
    })
    .sort((a, b) => hashOf(a.id) - hashOf(b.id));
}

/** Positions d'ouverture rencontrées souvent : il faut trouver une bonne réponse. */
const defenceItem = ({ key, fen, side, path, count, elsewhere, opponent, habit }) => ({
  kind: 'puzzle',
  id: `def/${key}`,
  fen,
  side,
  history: path,
  prompt:
    `Ton adversaire vient de jouer ${spoken(path.at(-1).san)}. ` +
    (count > 1
      ? `Tu as eu cette position ${count} fois${opponent && `, surtout contre ${opponent}`}. `
      : `Tes adversaires jouent souvent comme ça (${count + elsewhere} fois). `) +
    'Trouve une bonne réponse.',
  epilogue: habit && `D'habitude, tu joues ${spoken(habit)} ici.`,
});

/** Problèmes de Lichess sur l'erreur la plus fréquente, au score de l'utilisateur, avec le coup juste avant. */
async function problemItems(group, count) {
  const { rating = PROBLEM_RATING, seen = [] } = (await storage.get('problemes')) || {};
  const taken = new Set(seen);
  const items = [];
  while (items.length < count) {
    const problem = await pickProblem({ rating, seen: taken, weakness: group });
    if (!problem) break;
    taken.add(problem.id);
    const id = `exo/lichess-${problem.id}`;
    if (reviewOf(id).tries) continue;
    const { fen, line, last } = toExercise(problem);
    items.push({
      kind: 'puzzle',
      id,
      fen,
      side: fen.split(' ')[1],
      history: [last],
      prompt: `Ton adversaire vient de jouer ${spoken(last.san)}. Trouve le meilleur coup.`,
      line,
      needsMate: problem.themes.some((theme) => /^mateIn/.test(theme)),
    });
  }
  return items;
}

const openingItems = (openingId) =>
  linesOf(openingId).map((line) => ({ kind: 'line', id: `ouv/${line.id}`, openingId, line }));

/**
 * Séance du jour. Les deux tiers viennent des parties de l'utilisateur : ses fautes, ses coups à juger
 * et les positions que ses adversaires lui posent. Puis ses ouvertures, et deux tactiques.
 */
async function dailyItems() {
  const info = await insights();
  const openings = openingsToLearn(info).filter((choice) => choice.reason !== 'new');
  const lines = openings.flatMap((choice) => pick(openingItems(choice.id), 1));
  const group = info.advice || 'pieces';
  const [habit] = (await habitsFrom(info)).habits;
  const own = [
    ...(habit ? await habitItems(habit.key, 2) : []),
    ...(await errorItems((error) => error.group === group, 4)),
  ];
  const errors = [...new Map(own.map((item) => [item.id, item])).values()].slice(0, 4);
  const judged = pick(await judgeItems(6), 2);
  const lessons = Object.keys(LESSONS)
    .filter((id) => LESSONS[id].puzzles)
    .sort((a, b) => (LESSONS[b].group === group) - (LESSONS[a].group === group));
  const lesson = lessons.find((id) => !isKnown(`lecon/${id}`)) || lessons[0];
  const costly = (await positionsToDefend()).filter(({ cost }) => cost > 0).map(defenceItem);
  const tactics = await problemItems(group, 2).catch(() => []);
  if (!tactics.length) tactics.push(...pick(await lessonItems(lesson), 2));
  return [...errors, ...judged, ...pick(costly, 2), ...lines, ...tactics];
}

/**
 * @param {string} source « jour », « erreurs-<groupe> », « lecon-<leçon> », « ouverture-<ouverture> »,
 *   « motif-<habitude> », « partie-<partie> », « gaffe », « defense », « defense-<pseudo> » ou « position-<position> »
 * @returns {Promise<{title: string, items: object[], lessonId?: string}|null>} null si la source n'existe pas
 */
export async function createSession(source) {
  const [, type, key] =
    source.match(/^(jour|erreurs|lecon|ouverture|defense|position|gaffe|partie|motif)-?(.*)$/) || [];
  if (type === 'jour') return { title: 'Séance du jour', items: await dailyItems() };
  if (type === 'erreurs' && GROUP_NAME[key]) {
    return { title: 'Mes propres fautes', items: await errorItems((error) => error.group === key, SIZE) };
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
  if (type === 'gaffe') return { title: 'Coup sûr ou gaffe', items: pick(await judgeItems(), 10) };
  if (type === 'motif' && HABITS[key]) {
    return { title: HABITS[key].title, items: await habitItems(key, SIZE) };
  }
  if (type === 'partie') return { title: 'Mes erreurs dans cette partie', items: gameItems(key) };
  if (type === 'position') {
    const wanted = decodeURIComponent(key);
    const items = (await positionsToDefend()).filter((position) => position.key === wanted).map(defenceItem);
    return { title: 'Me défendre', items };
  }
  return null;
}

const RUSH_LENGTH = 60;
const RUSH_START = 550; // le début doit aller vite

/** Tactiques de la série éclair, du plus facile au plus difficile : problèmes de Lichess, sinon les exercices. */
export async function rushPuzzles() {
  const problems = await risingProblems(RUSH_START, RUSH_LENGTH).catch(() => []);
  return problems.length === RUSH_LENGTH ? problems : ownRushPuzzles();
}

async function ownRushPuzzles() {
  // Dans ces thèmes, plusieurs défenses se valent : la réponse ne peut pas être jugée sans moteur.
  const list = (await loadPuzzles()).filter(({ theme }) => theme !== 'piece-en-danger');
  const byTheme = Map.groupBy(list, (puzzle) => puzzle.theme);
  const difficulty = (puzzle) => {
    const group = byTheme.get(puzzle.theme);
    return group.indexOf(puzzle) / group.length; // chaque thème est rangé par difficulté dans le fichier
  };
  return list
    .map((puzzle) => ({ puzzle, rank: difficulty(puzzle) + 0.5 * Math.random() }))
    .filter(() => Math.random() < 0.5)
    .sort((a, b) => a.rank - b.rank)
    .map(({ puzzle }) => puzzle);
}
