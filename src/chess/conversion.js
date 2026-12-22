// Parties où l'utilisateur avait un net avantage : combien sont gagnées, et lesquelles sont à rejouer.
//
// L'avantage est mesuré en matériel, sans moteur : c'est rapide, et cela marche pour toutes les parties.
// Au moment de rejouer, le moteur choisit une position vraiment gagnante (voir winningStart).
import { storage } from '../data/storage.js';
import { emit } from '../state.js';
import { chancesFor, materialBalance, plies } from './analysis.js';
import { evaluate } from './engine.js';

export const CLEAR_LEAD = 3; // une pièce légère
const SURE = 75; // chances de gain (%) pour parler de position gagnante
const TRIES = 6;
const BATCH = 2;
const HEAD_START = 500; // ms, pour laisser l'écran s'afficher avant de calculer

let leads = null; // { [partie] : [demi-coup, avance] ou 0 }
let pending = null;

/** Moments où l'utilisateur est au trait avec un avantage qui tient depuis au moins un coup. */
function leadingMoments(game) {
  const found = [];
  let previous = 0;
  for (const [ply, move] of plies(game).entries()) {
    if (move.color !== game.side) continue;
    const lead = materialBalance(move.before, game.side);
    if (lead >= CLEAR_LEAD && previous >= CLEAR_LEAD) found.push({ ply, lead, fen: move.before });
    previous = lead;
  }
  return found;
}

/** Plus grand avantage d'une partie : { ply, lead, fen }, ou null. */
export function biggestLead(game) {
  return leadingMoments(game).reduce(
    (best, moment) => (best && best.lead >= moment.lead ? best : moment),
    null,
  );
}

/**
 * @param {object[]} games
 * @returns {Promise<{total: number, won: number, missed: {game: object, ply: number, lead: number}[]}>}
 */
export async function conversionOf(games) {
  leads ||= (await storage.get('avantages')) || {};
  let fresh = 0;
  for (const game of games) {
    if (leads[game.id] !== undefined) continue;
    const best = biggestLead(game);
    leads[game.id] = best ? [best.ply, best.lead] : 0;
    if (++fresh % BATCH === 0) await new Promise((resolve) => setTimeout(resolve)); // laisse l'écran réagir
  }
  if (fresh) storage.set('avantages', leads);
  const ahead = games.filter((game) => leads[game.id]);
  return {
    total: ahead.length,
    won: ahead.filter((game) => game.outcome === 'win').length,
    missed: ahead
      .filter((game) => game.outcome !== 'win')
      .map((game) => ({ game, ply: leads[game.id][0], lead: leads[game.id][1] })),
  };
}

/** Dernier résultat connu, ou null : lance alors le calcul, puis prévient avec l'événement 'conversion'. */
let latest = null;
export function conversionSoon(games) {
  const key = games.map((game) => game.id).join();
  if (latest?.key === key) return latest.result;
  pending ||= new Promise((resolve) => setTimeout(resolve, HEAD_START))
    .then(() => conversionOf(games))
    .then((result) => {
      latest = { key, result };
      emit('conversion');
    })
    .finally(() => (pending = null));
  return latest?.result || null;
}

/**
 * Position à rejouer : le plus grand avantage si le moteur le confirme, sinon un autre moment.
 * Le résultat est gardé. Sans position gagnante, la partie est retirée de la liste et du calcul.
 * @returns {Promise<{fen: string, ply: number}|null>}
 */
export async function winningStart(game) {
  const checked = leads?.[game.id]?.[2];
  if (checked != null) return { fen: plies(game)[checked].before, ply: checked };
  const moments = leadingMoments(game).sort((a, b) => b.lead - a.lead || a.ply - b.ply);
  const step = Math.max(1, Math.floor(moments.length / TRIES));
  let start = null;
  for (let i = 0; i < moments.length && !start; i += step) {
    const { fen, ply } = moments[i];
    if (chancesFor(await evaluate(fen), game.side) >= SURE) start = { fen, ply };
  }
  if (leads) {
    leads[game.id] = start ? [start.ply, materialBalance(start.fen, game.side), start.ply] : 0;
    storage.set('avantages', leads);
    latest = null;
  }
  return start;
}
