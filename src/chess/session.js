// Préparation des séances d'entraînement : choisit les exercices et les range dans le bon ordre.
//
// Un exercice est de l'un des deux types :
//   { kind: 'puzzle', id, fen, side, prompt, line?, needsMate?, error?, played?, history? }  trouver le bon coup
//   { kind: 'line', id, openingId, line }                                 réciter une variante
//   { kind: 'judge', id, fen, side, move, history }                          coup sûr ou gaffe ?
// `skill` est la faille travaillée, voir data/skills.js.
// Un 'puzzle' avec `spot` (menaces de dangers.js) commence par une question : quelle pièce te menace ?
// `played` est le coup de la partie, `history` les coups qui mènent à la position.
import { Chess } from '../../vendor/chess.js';
import { PUZZLES_URL } from '../config.js';
import { isDone, isDue, isKnown, pickFresh, reviewOf, sortForPractice, triedIds } from '../data/progress.js';
import { storage } from '../data/storage.js';
import { insights, openingsToLearn, positionsToDefend } from '../insights.js';
import { analyses, byDate, findGame, trainingGames } from '../state.js';
import { chancesFor, fromUci, materialBalance, plies, review } from './analysis.js';
import { dangersFor, isHidden } from './dangers.js';
import { HABITS, habitsFrom } from './habits.js';
import { GROUP_NAME } from './mistakes.js';
import { linesOf, OPENINGS, positionKey } from './openings.js';
import { pickProblem, risingProblems, toExercise } from './problems.js';
import { LESSONS, LICHESS_THEMES, PROMPTS } from './themes.js';
import { spoken } from './words.js';
import { t } from '../i18n.js';

const SIZE = 8;
const DAILY = 12;
const PROBLEM_RATING = 1000; // avant le premier passage dans « Problèmes »
const JUDGED = 24; // coups de chaque sorte à trier dans « Coup sûr ou gaffe »
const THREATS = 16; // menaces cherchées d'avance : assez pour en choisir, sans lire toutes les parties
const SAME_THREAT = 8; // demi-coups
const FIRST_THREAT = 5; // numéro du premier coup où l'on en cherche
const ACTIVE_THREATS = ['mate', 'aim', 'rank', 'fork']; // celles qui demandent une réponse, voir dangers.js

let puzzles = null;
async function loadPuzzles() {
  puzzles ||= await (await fetch(PUZZLES_URL)).json();
  return puzzles;
}

/** Variantes d'ouverture : elles se révisent, donc elles reviennent. */
const pick = (items, count) => sortForPractice(items, (item) => item.id).slice(0, count);

const isToReview = ({ id }) => !reviewOf(id).tries || isDue(id);

const cameFrom = (last, prompt) => t`Ton adversaire vient de jouer ${spoken(last.san)}. ${prompt}`;

/** Exercices de tactique d'une leçon, du plus facile au plus difficile, chacun avec le coup juste avant. */
async function ownLessonItems(themes) {
  return (await loadPuzzles())
    .filter((puzzle) => themes.includes(puzzle.theme))
    .map(({ id, theme, fen, line, last: [before, uci] }) => {
      const last = new Chess(before).move(fromUci(uci));
      return {
        kind: 'puzzle',
        id: `exo/${id}`,
        fen,
        side: fen.split(' ')[1],
        history: [last],
        prompt: cameFrom(last, PROMPTS[theme]),
        line,
        needsMate: /^mat-/.test(theme),
      };
    });
}

/**
 * Exercices d'une leçon : des problèmes de vraies parties (Lichess) quand le thème y existe, au score de
 * l'utilisateur, jamais deux fois le même. Sinon, ou sans réseau, les exercices de l'appli.
 */
async function lessonItems(lessonId) {
  const themes = LESSONS[lessonId].puzzles || [];
  const items = [];
  const taken = await seenProblems();
  const { rating = PROBLEM_RATING } = (await storage.get('problemes')) || {};
  const real = themes.filter((theme) => LICHESS_THEMES[theme]);
  try {
    for (let i = 0; real.length && i < SIZE; i++) {
      const theme = real[i % real.length];
      const [wanted] = LICHESS_THEMES[theme];
      // On commence un peu plus facile que son score, puis ça monte.
      const problem = await pickProblem({ rating: rating - 200 + i * 40, seen: taken, theme: wanted });
      if (!problem) break;
      taken.add(problem.id);
      items.push(problemItem(problem, PROMPTS[theme]));
    }
  } catch {
    // pas de réseau, et rien en réserve : nos exercices suffisent
  }
  const own = themes.filter((theme) => !items.length || !LICHESS_THEMES[theme]);
  return [...items, ...(own.length ? await ownLessonItems(own) : [])];
}

/** Positions des fautes de l'utilisateur, juste avant l'erreur, contre l'ordinateur aussi. */
async function errorItems(isWanted) {
  const { errors, training } = await insights();
  const all = [...errors, ...training].sort((a, b) => byDate(a.game, b.game));
  return all.filter(isWanted).map((error) => {
    const moves = plies(error.game);
    const played = moves[error.ply - 1];
    return {
      kind: 'puzzle',
      id: `exo/${error.game.id}-${error.ply}`,
      fen: played.before,
      side: error.game.side,
      prompt: trainingGames.has(error.game.id)
        ? t`Contre l'ordinateur, tu as joué la flèche rouge : grosse erreur. Trouve mieux.`
        : t`Contre ${error.game.opp}, tu as joué la flèche rouge : grosse erreur. Trouve mieux.`,
      played,
      history: moves.slice(0, error.ply - 1),
      error,
      skill: error.group,
    };
  });
}

/** Fautes commises dans une situation où l'utilisateur se trompe souvent, voir habits.js. */
async function habitItems(key) {
  const { matches } = await habitsFrom(await insights());
  return errorItems(({ game, ply }) => matches[key]?.has(`${game.id}-${ply}`));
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
    prompt: t`Coup ${move.n} : tu as joué la flèche rouge. Trouve mieux.`,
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
    .map(({ game, ply, group = 'pieces' }) => {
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
        skill: group,
      };
    })
    .sort((a, b) => hashOf(a.id) - hashOf(b.id));
}

/** La partie se joue-t-elle encore ? Sans analyse, on compte les pièces. */
function isUndecided(game, ply, fen) {
  const evaluation = analyses.get(game.id)?.evs[ply - 1];
  if (!evaluation) return Math.abs(materialBalance(fen, game.side)) <= 4;
  const chances = chancesFor(evaluation, game.side);
  return chances >= 15 && chances <= 95;
}

/**
 * Moments des parties de l'utilisateur où une menace se préparait. D'abord ceux où il s'est trompé, puis les
 * autres, des plus récents aux plus anciens.
 * @param {number} limit exercices pas encore réussis à trouver avant de s'arrêter
 */
async function threatItems(limit = THREATS) {
  const { errors, training, recent } = await insights();
  const found = new Map(); // une seule fois la même position
  const shown = new Map(); // demi-coups déjà pris dans chaque partie : la même menace dure plusieurs coups
  let fresh = 0;
  const add = (game, ply) => {
    const moves = plies(game);
    const { before: fen, n } = moves[ply - 1];
    const key = positionKey(fen);
    if (n < FIRST_THREAT || found.has(key) || !isUndecided(game, ply, fen)) return;
    const spot = dangersFor(fen, game.side).filter(isHidden);
    if (!spot.some(({ type }) => ACTIVE_THREATS.includes(type))) return;
    const near = shown.get(game.id) || [];
    if (near.some((other) => Math.abs(other - ply) <= SAME_THREAT)) return;
    shown.set(game.id, [...near, ply]);
    const id = `menace/${game.id}-${ply}`;
    if (!isDone(id)) fresh++;
    found.set(key, {
      kind: 'puzzle',
      id,
      fen,
      side: game.side,
      history: moves.slice(0, ply - 1),
      prompt: t`Contre ${game.opp}. Il prépare quelque chose : touche la pièce qui te menace.`,
      spot,
      game,
      ply,
      skill: 'menaces',
    });
  };
  const missed = [...errors, ...training].sort((a, b) => byDate(a.game, b.game));
  for (const { game, ply } of missed) if (fresh < limit) add(game, ply);
  for (const [i, game] of recent.entries()) {
    if (fresh >= limit) break;
    if (i % 4 === 3) await new Promise((resolve) => setTimeout(resolve)); // l'écran reste fluide
    plies(game).forEach((move, at) => move.color === game.side && add(game, at + 1));
  }
  return [...found.values()];
}

/** Positions d'ouverture rencontrées souvent : il faut trouver une bonne réponse. */
const defenceItem = ({ key, fen, side, path, count, elsewhere, opponent, habit }) => ({
  kind: 'puzzle',
  id: `def/${key}`,
  fen,
  side,
  history: path,
  prompt:
    t`Ton adversaire vient de jouer ${spoken(path.at(-1).san)}. ` +
    (count > 1
      ? t`Tu as eu cette position ${count} fois${opponent && t`, surtout contre ${opponent}`}. `
      : t`Tes adversaires jouent souvent comme ça (${count + elsewhere} fois). `) +
    t`Trouve une bonne réponse.`,
  habit,
});

/** Problèmes déjà faits, dans « Problèmes » comme dans les séances. */
export async function seenProblems() {
  const { seen = [] } = (await storage.get('problemes')) || {};
  const { seen: rushed = [] } = (await storage.get('eclair')) || {};
  return new Set([...seen, ...rushed, ...triedIds('exo/lichess-')]);
}

function problemItem(problem, prompt) {
  const { fen, line, last } = toExercise(problem);
  return {
    kind: 'puzzle',
    id: `exo/lichess-${problem.id}`,
    fen,
    side: fen.split(' ')[1],
    history: [last],
    prompt: cameFrom(last, prompt),
    line,
    needsMate: problem.themes.some((theme) => /^mateIn/.test(theme)),
  };
}

/** Problèmes de Lichess sur l'erreur la plus fréquente, au score de l'utilisateur, avec le coup juste avant. */
async function problemItems(group, count) {
  const { rating = PROBLEM_RATING } = (await storage.get('problemes')) || {};
  const taken = await seenProblems();
  const items = [];
  while (items.length < count) {
    const problem = await pickProblem({ rating, seen: taken, weakness: group });
    if (!problem) break;
    taken.add(problem.id);
    items.push({ ...problemItem(problem, t`Trouve le meilleur coup.`), skill: group });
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
  const lines = openings.flatMap((choice) => pick(openingItems(choice.id).filter(isToReview), 1));
  const group = info.advice || 'pieces';
  const [habit] = (await habitsFrom(info)).habits;
  const own = [
    ...(habit ? pickFresh(await habitItems(habit.key), 2) : []),
    ...pickFresh(await errorItems((error) => error.group === group), 4),
  ];
  const errors = [...new Map(own.map((item) => [item.id, item])).values()].slice(0, 4);
  // La même position ne sert pas deux fois : ni aujourd'hui, ni si elle a déjà été travaillée.
  const today = new Set(errors.map(({ id }) => id));
  const isNew = ({ game, ply }) => {
    const id = `exo/${game.id}-${ply}`;
    return !today.has(id) && !reviewOf(id).tries;
  };
  const judged = pickFresh((await judgeItems()).filter(isNew), 2);
  const lessons = Object.keys(LESSONS)
    .filter((id) => LESSONS[id].puzzles)
    .sort((a, b) => (LESSONS[b].group === group) - (LESSONS[a].group === group));
  const lesson = lessons.find((id) => !isKnown(`lecon/${id}`)) || lessons[0];
  const costly = (await positionsToDefend()).filter(({ cost }) => cost > 0).map(defenceItem);
  const threats = pickFresh(await threatItems(4), 2);
  const mine = [...errors, ...threats, ...judged, ...pickFresh(costly, 2), ...lines];
  // Quand il reste peu de fautes à revoir, des problèmes nouveaux complètent la séance.
  const count = Math.max(2, DAILY - mine.length);
  const tactics = await problemItems(group, count).catch(() => []);
  if (!tactics.length) tactics.push(...pickFresh(await lessonItems(lesson), count));
  return [...mine, ...tactics];
}

/** Tous les exercices d'une source : { title, items, count, lessonId?, isRevision? }, ou null. */
async function poolOf(type, key) {
  if (type === 'erreurs' && GROUP_NAME[key]) {
    return { title: t`Mes propres fautes`, items: await errorItems((error) => error.group === key) };
  }
  if (type === 'lecon' && LESSONS[key]) {
    const { name, group: skill } = LESSONS[key];
    const items = (await lessonItems(key)).map((item) => ({ ...item, skill }));
    return { title: name, items, lessonId: key };
  }
  if (type === 'ouverture' && OPENINGS[key]) {
    return { title: OPENINGS[key].name, items: openingItems(key), isRevision: true };
  }
  if (type === 'defense') {
    const name = decodeURIComponent(key);
    const items = (await positionsToDefend(name)).map(defenceItem);
    return { title: name ? t`Me défendre contre ${name}` : t`Me défendre`, items };
  }
  if (type === 'menaces') return { title: t`Menaces cachées`, items: await threatItems() };
  if (type === 'gaffe') return { title: t`Coup sûr ou gaffe`, items: await judgeItems(), count: 10 };
  if (type === 'motif' && HABITS[key]) return { title: HABITS[key].title, items: await habitItems(key) };
  if (type === 'partie') {
    const items = gameItems(key);
    return { title: t`Mes erreurs dans cette partie`, items, count: items.length, isOrdered: true };
  }
  if (type === 'position') {
    const wanted = decodeURIComponent(key);
    const items = (await positionsToDefend()).filter((position) => position.key === wanted).map(defenceItem);
    return { title: t`Me défendre`, items, isChosen: true };
  }
  return null;
}

/**
 * @param {string} source « jour », « erreurs-<groupe> », « lecon-<leçon> », « ouverture-<ouverture> »,
 *   « motif-<habitude> », « partie-<partie> », « gaffe », « menaces », « defense », « defense-<pseudo> » ou « position-<position> »
 * @param {boolean} [redo] reprendre aussi les exercices déjà faits
 * @returns {Promise<{title: string, items: object[], lessonId?: string, isAllDone?: boolean}|null>}
 *   null si la source n'existe pas ; isAllDone : il y a des exercices, mais ils sont tous faits
 */
export async function createSession(source, redo = false) {
  const [, type, key] =
    source.match(/^(jour|erreurs|lecon|ouverture|defense|position|gaffe|menaces|partie|motif)-?(.*)$/) || [];
  if (type === 'jour') return { title: t`Séance du jour`, items: await dailyItems() };
  const pool = await poolOf(type, key);
  if (!pool) return null;
  const { title, items, lessonId, count = SIZE, isRevision, isChosen, isOrdered } = pool;
  let chosen;
  if (isChosen) chosen = items.slice(0, count);
  else if (redo) chosen = pick(items, count);
  // Une variante revient quand il est temps de la réviser, pas avant.
  else if (isRevision) chosen = pick(items.filter(isToReview), count);
  // Les fautes d'une partie gardent leur ordre ; celles déjà corrigées sont passées.
  else if (isOrdered) chosen = items.filter(({ id }) => !isDone(id));
  else chosen = pickFresh(items, count);
  return { title, lessonId, isRevision, items: chosen, isAllDone: items.length > 0 && !chosen.length };
}

const RUSH_LENGTH = 60;
const RUSH_START = 550; // le début doit aller vite

/** Tactiques de la série éclair, du plus facile au plus difficile : problèmes de Lichess, sinon les exercices. */
/** @param {{themes?: string[], start?: number}} [mode] thèmes voulus, du plus simple au plus dur */
export async function rushPuzzles({ themes, start = RUSH_START } = {}) {
  const problems = await risingProblems(start, RUSH_LENGTH, await seenProblems(), { themes }).catch(() => []);
  return problems.length === RUSH_LENGTH ? problems : ownRushPuzzles(Boolean(themes));
}

async function ownRushPuzzles(onlyMates) {
  // Dans ces thèmes, plusieurs défenses se valent : la réponse ne peut pas être jugée sans moteur.
  const list = (await loadPuzzles()).filter(
    ({ theme }) => theme !== 'piece-en-danger' && (!onlyMates || theme.startsWith('mat-')),
  );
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
