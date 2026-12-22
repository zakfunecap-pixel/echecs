// Ce que l'appli sait des forces et faiblesses de l'utilisateur, recalculé seulement si besoin.
import { chooseOpenings, openingResults } from './chess/repertoire.js';
import { linesOf } from './chess/openings.js';
import { computeStats } from './chess/stats.js';
import { isKnown } from './data/progress.js';
import { storage } from './data/storage.js';
import { analyses, games, on } from './state.js';

let cached = null;
const forget = () => (cached = null);
on('games', forget);
on('analysis', forget);

async function compute() {
  const previous = await storage.get('conseil');
  const stats = await computeStats(games, analyses, previous);
  if (stats.advice && stats.advice !== previous) storage.set('conseil', stats.advice);
  return { ...stats, openings: await openingResults(stats) };
}

/** @returns {Promise<object>} résultat de computeStats, plus `openings` (résultats par ouverture) */
export const insights = () => (cached ||= compute());

/** Une ouverture est sue quand toutes ses variantes le sont. */
export const isOpeningKnown = (id) => Boolean(id) && linesOf(id).every((line) => isKnown(`ouv/${line.id}`));

export const openingsToLearn = ({ openings, advice }) => chooseOpenings(openings, advice, isOpeningKnown);
