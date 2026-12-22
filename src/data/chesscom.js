// Lecture des parties publiques sur api.chess.com, un mois à la fois.
//
// On respecte leurs règles : requêtes l'une après l'autre, cache du navigateur (ETag, gzip), et
// arrêt pendant plusieurs heures dès que le service refuse.
import { SYNC } from '../config.js';
import { storage } from './storage.js';

const WAIT_MESSAGE = 'chess.com demande de patienter. Nouvel essai dans quelques heures.';

/** « 2026/12 » */
export const monthKey = (date) =>
  `${date.getUTCFullYear()}/${String(date.getUTCMonth() + 1).padStart(2, '0')}`;

export const monthUrl = (username, month) =>
  `https://api.chess.com/pub/player/${username.toLowerCase()}/games/${month}`;

let queue = Promise.resolve();

/**
 * Lit un mois, l'enregistre sous la clé donnée et rend ses PGN.
 * En cas d'échec, l'erreur porte un message destiné à l'écran.
 */
export function loadMonth(username, month, key = `mois/${month}`) {
  const result = queue.then(() => fetchMonth(username, month, key));
  queue = result.catch(() => {});
  return result;
}

async function fetchMonth(username, month, key) {
  if (Date.now() < ((await storage.get('pause')) || 0)) throw new Error(WAIT_MESSAGE);

  let response;
  try {
    response = await fetch(monthUrl(username, month));
  } catch {
    throw new Error('chess.com est injoignable. Vérifie ta connexion.');
  }
  if (response.status === 403 || response.status === 429) {
    await storage.set('pause', Date.now() + SYNC.pauseAfterRefusal);
    throw new Error(WAIT_MESSAGE);
  }
  const isEmpty = response.status === 404; // aucune partie ce mois-là
  if (!response.ok && !isEmpty) throw new Error(`chess.com a répondu par une erreur (${response.status}).`);

  const { games = [] } = isEmpty ? {} : await response.json();
  const pgns = games.filter((game) => game.pgn && game.rules === 'chess').map((game) => game.pgn);
  await storage.set(key, { pgns, at: Date.now() });
  return pgns;
}

/** Mois à relire : le mois en cours, et le précédent si sa copie date d'avant sa fin. */
export async function monthsToRefresh(now = new Date()) {
  const current = monthKey(now);
  const firstDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const previous = monthKey(new Date(firstDay - 86_400_000));
  const copy = await storage.get(`mois/${previous}`);
  return copy && copy.at < firstDay ? [previous, current] : [current];
}
