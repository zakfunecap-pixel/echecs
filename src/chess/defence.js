// « Me défendre » : ce que les adversaires jouent vraiment, et les positions où il faut une réponse.
//
// On suit les premiers coups des parties de l'utilisateur, et on regroupe les positions qui reviennent.
// Les parties des adversaires suivis contre d'autres joueurs comptent aussi, tant que le camp de
// l'utilisateur y joue comme lui : ce sont des positions qu'il peut vraiment rencontrer.
import { french } from './analysis.js';
import { positionKey } from './openings.js';
import { expectedOf, firstMoves, openingOf, pointsOf } from './repertoire.js';

const FIRST_PLY = 3; // l'adversaire a joué au moins deux coups
const LAST_PLY = 15;
const PRIOR = 4; // peu de parties, peu de certitude
const KEPT = 16;
const BATCH = 25;

const breathe = (i) => i % BATCH === BATCH - 1 && new Promise((resolve) => setTimeout(resolve));

/** « 1. d4 d5 2. c4 » */
export const pathText = (moves) =>
  moves.map((move) => (move.color === 'w' ? `${move.n}. ` : '') + french(move.san)).join(' ');

const increment = (map, key) => map.set(key, (map.get(key) || 0) + 1);
const mostFrequent = (map) => [...map].sort((a, b) => b[1] - a[1])[0];

/**
 * Positions d'ouverture qui reviennent, celles qui coûtent le plus de points d'abord.
 * @param {object} options
 * @param {object[]} options.games parties de l'utilisateur
 * @param {{game: object, ply: number}[]} options.errors ses grosses erreurs connues
 * @param {object[]} [options.others] parties d'adversaires suivis, vues de leur côté
 * @param {number} options.minimum nombre de fois où la position doit avoir été vue
 * @returns {Promise<object[]>} { key, fen, side, path, count, elsewhere, score, blunders, opponent, habit, cost }
 */
export async function facedPositions({ games, errors, others = [], minimum }) {
  const positions = new Map();
  const habits = new Set(); // coups déjà joués par l'utilisateur, par position
  const blunders = new Set(errors.map(({ game, ply }) => `${game.id} ${ply}`));

  const entryFor = (moves, i) => {
    const key = positionKey(moves[i].before);
    if (!positions.has(key)) {
      positions.set(key, {
        key,
        fen: moves[i].before,
        side: moves[i].color,
        path: moves.slice(0, i),
        count: 0,
        elsewhere: 0,
        points: 0,
        expected: 0,
        blunders: 0,
        opponents: new Map(),
        replies: new Map(),
      });
    }
    return positions.get(key);
  };

  for (const [i, game] of games.entries()) {
    await breathe(i);
    const moves = firstMoves(game);
    for (const [ply, move] of moves.slice(0, LAST_PLY).entries()) {
      if (move.color !== game.side) continue;
      habits.add(`${positionKey(move.before)} ${move.san}`);
      if (ply < FIRST_PLY) continue;
      const entry = entryFor(moves, ply);
      entry.count++;
      entry.points += pointsOf(game);
      entry.expected += expectedOf(game);
      if (blunders.has(`${game.id} ${ply + 1}`)) entry.blunders++;
      increment(entry.opponents, game.opp);
      increment(entry.replies, move.san);
    }
  }
  for (const [i, game] of others.entries()) {
    await breathe(i);
    const moves = firstMoves(game);
    for (const [ply, move] of moves.slice(0, LAST_PLY).entries()) {
      if (move.color === game.side) continue; // coup de l'adversaire suivi
      if (ply >= FIRST_PLY) entryFor(moves, ply).elsewhere++;
      if (!habits.has(`${positionKey(move.before)} ${move.san}`)) break;
    }
  }

  const ranked = [...positions.values()]
    .filter(({ count, elsewhere }) => count + elsewhere >= minimum)
    .map((entry) => ({
      ...entry,
      score: entry.count ? entry.points / entry.count : null,
      opponent: mostFrequent(entry.opponents)?.[1] > 1 ? mostFrequent(entry.opponents)[0] : '', // si répété
      habit: mostFrequent(entry.replies)?.[0] || '',
      cost: (entry.expected - entry.points + entry.blunders) / (entry.count + PRIOR),
      text: pathText(entry.path),
    }))
    .sort((a, b) => b.cost - a.cost || b.count + b.elsewhere - a.count - a.elsewhere);

  // Une seule position par branche : sa suite et son début poseraient presque la même question.
  const kept = [];
  for (const entry of ranked) {
    const isSameBranch = ({ side, text }) =>
      side === entry.side && (text.startsWith(entry.text) || entry.text.startsWith(text));
    if (!kept.some(isSameBranch)) kept.push(entry);
    if (kept.length === KEPT) break;
  }
  return kept;
}

/**
 * Ouvertures rencontrées, les plus fréquentes d'abord.
 * @returns {Promise<{id: string, side: 'w'|'b', count: number, score: number, expected: number, opponents: string[]}[]>}
 */
export async function facedOpenings(games) {
  const found = new Map();
  for (const [i, game] of games.entries()) {
    await breathe(i);
    const id = openingOf(game);
    if (!id) continue;
    const entry = found.get(id) || {
      id,
      side: game.side,
      count: 0,
      points: 0,
      expected: 0,
      names: new Map(),
    };
    entry.count++;
    entry.points += pointsOf(game);
    entry.expected += expectedOf(game);
    increment(entry.names, game.opp);
    found.set(id, entry);
  }
  return [...found.values()]
    .map(({ names, points, expected, ...entry }) => ({
      ...entry,
      score: points / entry.count,
      expected: expected / entry.count,
      opponents: [...names].sort((a, b) => b[1] - a[1]).map(([name]) => name),
    }))
    .sort((a, b) => b.count - a.count);
}
