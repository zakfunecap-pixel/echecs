// Ce que l'appli sait des forces et faiblesses de l'utilisateur, recalculé seulement si besoin.
import { chooseOpenings, openingResults, repliesFaced } from './chess/repertoire.js';
import { facedPositions } from './chess/defence.js';
import { linesOf } from './chess/openings.js';
import { computeStats, trainingErrors } from './chess/stats.js';
import { DEFENCE } from './config.js';
import { followedRivals } from './data/history.js';
import { isKnown } from './data/progress.js';
import { seedSkills } from './data/skills.js';
import { storage } from './data/storage.js';
import { analyses, byDate, emit, games, on, rivalGames, trainingGames } from './state.js';

let cached = null;
let replies = null;
const defence = new Map(); // positions à préparer, par adversaire ('' : tous)
const forget = () => {
  cached = null;
  replies = null;
  defence.clear();
};
on('games', forget);
on('analysis', forget);
on('rivals', () => defence.clear());

async function compute() {
  const previous = await storage.get('conseil');
  const stats = await computeStats(games, analyses, previous);
  if (stats.advice && stats.advice !== previous) storage.set('conseil', stats.advice);
  seedSkills(stats.errors);
  return {
    ...stats,
    training: await trainingErrors(trainingGames, analyses),
    openings: await openingResults(stats),
  };
}

/** @returns {Promise<object>} résultat de computeStats, plus `openings` (résultats par ouverture)
 *   et `training` (erreurs contre l'ordinateur) */
export const insights = () => (cached ||= compute());

/** Dernier bilan connu, ou null. S'il n'est plus à jour, prévient avec 'insights' une fois recalculé. */
let latest = { source: null, stats: null };
export function insightsSoon() {
  const source = insights();
  if (latest.source !== source) {
    latest.source = source;
    source.then((stats) => {
      if (latest.source !== source) return;
      latest.stats = stats;
      emit('insights');
    });
  }
  return latest.stats;
}

/** Une ouverture est sue quand toutes ses variantes le sont. */
export const isOpeningKnown = (id) => Boolean(id) && linesOf(id).every((line) => isKnown(`ouv/${line.id}`));

export const openingsToLearn = ({ openings, advice }) => chooseOpenings(openings, advice, isOpeningKnown);

export const recentGames = () => [...games.values()].sort(byDate).slice(0, DEFENCE.window);

/** Coups des vrais adversaires, par position, voir repliesFaced(). */
export const repliesSeen = () => (replies ||= repliesFaced(recentGames()));

/**
 * Positions à préparer contre tous, ou contre un seul adversaire.
 * @param {string} [name] pseudo de l'adversaire
 */
export function positionsToDefend(name = '') {
  if (!defence.has(name)) defence.set(name, findPositions(name));
  return defence.get(name);
}

async function findPositions(name) {
  const { errors } = await insights();
  const names = name ? [name] : followedRivals();
  return facedPositions({
    games: name ? [...games.values()].filter((game) => game.opp === name) : recentGames(),
    others: names.flatMap((rival) => rivalGames.get(rival) || []),
    errors,
    minimum: name ? DEFENCE.minimumAgainst : DEFENCE.minimum,
  });
}
