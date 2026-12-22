// Résultats de l'utilisateur par ouverture, et choix des ouvertures à travailler.
//
// Le choix suit ses parties : une ouverture remonte quand il y perd plus de points que prévu, et laisse
// la place à la suivante quand elle est sue. Une nouveauté est aussi proposée selon ses erreurs.
import { Chess } from '../../vendor/chess.js';
import { ADVICE } from './mistakes.js';
import { linesOf, OPENINGS, positionKey } from './openings.js';

/** En dessous, les résultats d'une ouverture ne disent rien de fiable. */
export const ENOUGH_GAMES = 8;

/** Retard moyen (en points par partie) à partir duquel une ouverture est jugée faible. */
const WEAK = 0.03;
const READ_PLIES = 20;
const EARLY_PLY = 24; // les 12 premiers coups
const RECENT_GAMES = 10;

const openingCache = new Map();

/** Premiers coups d'une partie. Bien plus rapide que de relire tout le PGN. */
export function firstMoves(game) {
  if (!openingCache.has(game.id)) {
    const text = game.pgn.slice(game.pgn.lastIndexOf(']\n') + 1).replace(/\{[^}]*\}/g, ' ');
    const sans = text.split(/\s+/).filter((token) => /^[a-hKQRBNO]/.test(token));
    const chess = new Chess();
    const moves = [];
    for (const san of sans.slice(0, READ_PLIES)) {
      const n = chess.moveNumber();
      moves.push(Object.assign(chess.move(san), { n }));
    }
    openingCache.set(game.id, moves);
  }
  return openingCache.get(game.id);
}

/**
 * Ce que les vrais adversaires ont joué dans chaque position de début de partie.
 * @returns {Promise<Map<string, string[]>>} position : coups en SAN, répétés autant de fois qu'ils ont été joués
 */
export async function repliesFaced(games) {
  const replies = new Map();
  for (const [i, game] of games.entries()) {
    if (i % 10 === 9) await new Promise((resolve) => setTimeout(resolve)); // laisse l'écran réagir
    for (const move of firstMoves(game)) {
      if (move.color === game.side) continue;
      const key = positionKey(move.before);
      if (!replies.has(key)) replies.set(key, []);
      replies.get(key).push(move.san);
    }
  }
  return replies;
}

/** Ouverture du répertoire qui correspond à une partie, ou null. */
export function openingOf(game, moves = firstMoves(game)) {
  const text = moves
    .slice(0, 8)
    .map((move) => move.san)
    .join(' ');
  const found = Object.entries(OPENINGS).find(
    ([, { side, match }]) => side === game.side && moves.length > 3 && match.test(text),
  );
  return found?.[0] || null;
}

export const pointsOf = (game) => ({ win: 1, draw: 0.5, loss: 0 })[game.outcome];

/** Points attendus selon l'écart de classement Elo. */
export function expectedOf(game) {
  const mine = +(game.side === 'w' ? game.wr : game.br);
  const theirs = +game.oppElo;
  return mine && theirs ? 1 / (1 + 10 ** ((theirs - mine) / 400)) : 0.5;
}

const sum = (list, valueOf) => list.reduce((total, item) => total + valueOf(item), 0);

/**
 * Premier coup de la partie qui sort des variantes à apprendre, si c'est l'utilisateur qui en sort.
 * @returns {{key: string, played: object, expected: object}|null}
 */
function deviationOf(game, moves, openingId) {
  const expected = new Map(); // position → coups prévus
  for (const line of linesOf(openingId)) {
    for (const move of line.moves) {
      if (move.color !== game.side) continue;
      const key = positionKey(move.before);
      expected.set(key, [...(expected.get(key) || []), move]);
    }
  }
  for (const move of moves) {
    const choices = move.color === game.side && expected.get(positionKey(move.before));
    if (choices && !choices.some((choice) => choice.san === move.san)) {
      return { key: `${positionKey(move.before)} ${move.san}`, played: move, expected: choices[0] };
    }
  }
  return null;
}

/** Écart le plus fréquent, seulement s'il s'est répété. */
function usualDeviation(list, openingId) {
  const seen = new Map();
  for (const { game, moves } of list) {
    const deviation = deviationOf(game, moves, openingId);
    if (!deviation) continue;
    const entry = seen.get(deviation.key) || { ...deviation, count: 0 };
    entry.count++;
    seen.set(deviation.key, entry);
  }
  const [top] = [...seen.values()].sort((a, b) => b.count - a.count);
  return top?.count > 1 ? top : null;
}

/**
 * @param {object} stats résultat de computeStats (parties récentes et grosses erreurs)
 * @returns {Promise<Map<string, object>>} par ouverture : games, points, score et expected (0 à 1), weakness,
 *   isWeak, recentScore, earlyErrors, deviation
 */
export async function openingResults({ recent, errors }) {
  const groups = new Map();
  for (const [i, game] of recent.entries()) {
    if (i % 25 === 24) await new Promise((resolve) => setTimeout(resolve)); // laisse l'écran réagir
    const moves = firstMoves(game);
    const id = openingOf(game, moves);
    if (id) groups.set(id, [...(groups.get(id) || []), { game, moves }]);
  }
  const results = new Map();
  for (const [id, list] of groups) {
    const games = list.map((item) => item.game);
    const ids = new Set(games.map((game) => game.id));
    const count = games.length;
    const points = sum(games, pointsOf);
    const expected = sum(games, expectedOf);
    // Le « + ENOUGH_GAMES » ramène vers zéro les ouvertures peu jouées : peu de parties, peu de certitude.
    const weakness = (expected - points) / (count + ENOUGH_GAMES);
    const latest = games.slice(0, RECENT_GAMES); // les plus récentes d'abord
    results.set(id, {
      id,
      count,
      points,
      score: points / count,
      expected: expected / count,
      weakness,
      isWeak: count >= ENOUGH_GAMES && weakness >= WEAK,
      recentScore: count >= 2 * RECENT_GAMES ? sum(latest, pointsOf) / latest.length : null,
      earlyErrors: errors.filter((error) => ids.has(error.game.id) && error.ply <= EARLY_PLY).length,
      deviation: usualDeviation(list, id),
    });
  }
  return results;
}

/**
 * Ouvertures à travailler maintenant : une par couleur, puis une nouveauté par couleur.
 * @param {Map<string, object>} results résultat de openingResults
 * @param {string|null} advice groupe d'erreurs dominant
 * @param {(openingId: string) => boolean} isMastered
 * @returns {{id: string, reason: 'weak'|'frequent'|'new'}[]}
 */
export function chooseOpenings(results, advice, isMastered) {
  const chosen = [];
  for (const side of ['w', 'b']) {
    const mine = [...results.values()].filter(({ id }) => OPENINGS[id].side === side && !isMastered(id));
    const weak = mine.filter((result) => result.isWeak).sort((a, b) => b.weakness - a.weakness)[0];
    const frequent = mine.sort((a, b) => b.count - a.count)[0];
    const main = weak || frequent;
    if (main) chosen.push({ id: main.id, reason: weak ? 'weak' : 'frequent' });

    const fresh = advice && ADVICE[advice][side === 'w' ? 'white' : 'black'];
    const isKnown = results.get(fresh)?.count >= ENOUGH_GAMES || isMastered(fresh);
    if (fresh && !isKnown && fresh !== main?.id) chosen.push({ id: fresh, reason: 'new' });
  }
  return chosen;
}
