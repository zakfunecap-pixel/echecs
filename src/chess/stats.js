// Bilan des grosses erreurs sur les dernières parties de la cadence étudiée, voir pace.js.
import { PRECOMPUTED_STATS_URL, STATS } from '../config.js';
import { isOwner } from '../data/player.js';
import { storage } from '../data/storage.js';
import { byDate } from '../state.js';
import { isMainPace, mainPace } from './pace.js';
import { measure, plies } from './analysis.js';
import { adviceFor, classify, GROUP_OF } from './mistakes.js';

let precomputed = null; // { empreinte de la partie : [[demi-coup, type], …] }
const errorsByGame = new Map();

// Gardées sur l'appareil : relire 200 parties à chaque ouverture prendrait plusieurs secondes sur un téléphone.
const STORED = 'fautes'; // { partie : [[demi-coup, type], …] }
const SLICE = 12; // ms de calcul d'affilée avant de laisser l'écran répondre
let isRestored = false;
let isChanged = false;

async function restore() {
  if (isRestored) return;
  isRestored = true;
  for (const [id, errors] of Object.entries((await storage.get(STORED)) || {})) errorsByGame.set(id, errors);
}

/** Enregistre ce qui vient d'être calculé, pour les seules parties encore utiles. */
function keep(list) {
  if (!isChanged) return;
  isChanged = false;
  const useful = list.filter(({ id }) => errorsByGame.has(id));
  storage.set(STORED, Object.fromEntries(useful.map(({ id }) => [id, errorsByGame.get(id)])));
}

let sliceEnd = 0;
/** Rend la main à l'écran de temps en temps. */
async function breathe() {
  if (performance.now() < sliceEnd) return;
  await new Promise((resolve) => setTimeout(resolve));
  sliceEnd = performance.now() + SLICE;
}

/** Le fichier précalculé est public : il désigne les parties par une empreinte, pas par leur identifiant. */
async function fingerprint(id) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
  return [...new Uint8Array(digest)]
    .slice(0, 8)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function loadPrecomputed() {
  if (!isOwner()) return {}; // ce bilan est celui du propriétaire
  try {
    const response = await fetch(PRECOMPUTED_STATS_URL);
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
}

/** Grosses erreurs de l'utilisateur dans une partie analysée : [[demi-coup, type], …] */
export function blundersOf(game, evs) {
  return plies(game).flatMap((move, i) =>
    move.color === game.side && measure(move, evs[i], evs[i + 1]).kind === 'blunder'
      ? [[i + 1, classify(move, evs[i], evs[i + 1])]]
      : [],
  );
}

async function errorsOf(game, analyses) {
  if (!errorsByGame.has(game.id)) {
    const analysis = analyses.get(game.id);
    const errors = analysis ? blundersOf(game, analysis.evs) : precomputed[await fingerprint(game.id)];
    if (!errors) return null;
    errorsByGame.set(game.id, errors);
    isChanged = true;
    await breathe();
  }
  return errorsByGame.get(game.id);
}

/**
 * Grosses erreurs des dernières parties contre l'ordinateur déjà analysées. Elles servent d'exercices, mais ne
 * comptent pas dans le bilan : on n'y joue ni contre la pendule, ni contre des adversaires de son niveau.
 */
export async function trainingErrors(trainingGames, analyses) {
  const errors = [];
  for (const game of [...trainingGames.values()].sort(byDate).slice(0, STATS.window)) {
    if (!analyses.has(game.id)) continue;
    for (const [ply, type] of await errorsOf(game, analyses))
      errors.push({ game, ply, type, group: GROUP_OF[type] });
  }
  return errors;
}

/**
 * @param {string} [previousAdvice] dernier groupe conseillé, voir adviceFor
 * @returns {Promise<{recent: object[], analysed: number, pending: object[], errors: object[], counts: object, advice: string|null}>}
 */
export async function computeStats(games, analyses, previousAdvice) {
  precomputed ||= await loadPrecomputed();
  await restore();
  const pace = mainPace([...games.values()]);
  const recent = [...games.values()]
    .filter((game) => isMainPace(game, pace))
    .sort(byDate)
    .slice(0, STATS.window);

  const pending = [];
  const errors = [];
  for (const game of recent) {
    const found = await errorsOf(game, analyses);
    if (!found) pending.push(game);
    else for (const [ply, type] of found) errors.push({ game, ply, type, group: GROUP_OF[type] });
  }
  keep(recent);
  const counts = {};
  for (const { group } of errors) counts[group] = (counts[group] || 0) + 1;

  const analysed = recent.length - pending.length;
  const advice = analysed >= STATS.minimum ? adviceFor(counts, previousAdvice) : null;
  return { recent, analysed, pending, errors, counts, advice };
}
