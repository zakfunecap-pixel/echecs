// Lecture des parties publiques sur api.chess.com, un mois à la fois.
//
// On respecte leurs règles : requêtes l'une après l'autre, cache du navigateur (ETag, gzip), et
// arrêt pendant plusieurs heures dès que le service refuse.
import { player } from './player.js';
import { SYNC } from '../config.js';
import { formatTime } from '../dom.js';
import { trimPgn } from './compact.js';
import { storage } from './storage.js';
import { t } from '../i18n.js';

const waitMessage = (until) =>
  t`chess.com demande de patienter. Nouvel essai à partir de ${formatTime(until)}.`;

/** « 2026/12 » */
export const monthKey = (date) =>
  `${date.getUTCFullYear()}/${String(date.getUTCMonth() + 1).padStart(2, '0')}`;

export const monthUrl = (username, month) =>
  `https://api.chess.com/pub/player/${encodeURIComponent(username.toLowerCase())}/games/${month}`;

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

/** Le refus vise l'appareil, pas le joueur : la pause vaut donc pour tous. */
async function pauseEnd() {
  const own = player() ? await storage.get('pause') : 0; // sans joueur, aucune base à ouvrir
  return Math.max(own || 0, Number(localStorage.getItem('pause')) || 0);
}

/** Une requête à chess.com. L'erreur porte un message destiné à l'écran. */
async function request(url) {
  const pause = await pauseEnd();
  if (Date.now() < pause) throw new Error(waitMessage(pause));

  let response;
  try {
    response = await fetch(url, {
      cache: 'no-cache', // redemande toujours si la copie est à jour (ETag), sans tout retélécharger
      signal: AbortSignal.timeout(SYNC.timeout), // sinon, une requête figée par iOS bloquerait les suivantes
    });
  } catch {
    throw Object.assign(new Error(t`chess.com est injoignable. Nouvel essai automatique.`), {
      isNetwork: true,
    });
  }
  if (response.status === 403 || response.status === 429) {
    const until = Date.now() + SYNC.pauseAfterRefusal;
    localStorage.setItem('pause', until);
    throw new Error(waitMessage(until));
  }
  if (!response.ok && response.status !== 404)
    throw new Error(t`chess.com a répondu par une erreur (${response.status}).`);
  return response;
}

/**
 * Cherche un joueur.
 * @returns {Promise<{name: string, since: number}|null>} null s'il n'existe pas
 */
export async function findPlayer(username) {
  const response = await request(
    `https://api.chess.com/pub/player/${encodeURIComponent(username.toLowerCase())}`,
  );
  if (response.status === 404) return null;
  const { url = '', joined = 0 } = await response.json();
  const written = url.split('/').at(-1); // avec ses majuscules
  return {
    name: written.toLowerCase() === username.toLowerCase() ? written : username,
    since: joined * 1000,
  };
}

async function fetchMonth(username, month, key) {
  const response = await request(monthUrl(username, month));
  const isEmpty = response.status === 404; // aucune partie ce mois-là
  const { games = [] } = isEmpty ? {} : await response.json();
  const pgns = games.filter((game) => game.pgn && game.rules === 'chess').map((game) => trimPgn(game.pgn));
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
