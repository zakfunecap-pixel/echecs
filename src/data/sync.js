// Recherche automatique des nouvelles parties.
//
// chess.com publie une partie terminée avec un délai variable. On demande donc à chaque retour dans
// l'appli, puis encore quelques fois, de plus en plus espacées, tant que l'écran reste allumé.
import { player } from './player.js';
import { STATS, SYNC } from '../config.js';
import { formatDate, formatTime, plural } from '../dom.js';
import { byDate, emit, games, state } from '../state.js';
import { fillHistory, pastMonths, stopFilling } from './history.js';
import { loadMonth, monthsToRefresh } from './chesscom.js';
import { addGame } from './collection.js';
import { storage } from './storage.js';
import { t } from '../i18n.js';

let lastRequest = 0;
let retries = 0;
let timer = 0;
let running = false;

export const isSyncing = () => running;
export const checkedRecently = () => Date.now() - lastRequest < SYNC.minInterval;

/** Date de la dernière partie publiée par chess.com, ou '' (les parties collées ne comptent pas). */
export function lastPublished() {
  const [game] = [...games.values()].filter(({ url }) => url).sort(byDate);
  return game ? t`${formatDate(game.end)} à ${formatTime(game.end)}` : '';
}

export function setSyncMessage(message) {
  state.syncMessage = message;
  emit('sync');
}

/** Lance une recherche, ou la programme si la dernière date de moins d'une minute. */
export async function refresh({ isRetry = false } = {}) {
  if (!isRetry) retries = 0;
  clearTimeout(timer);
  if (running) return;
  if (!navigator.onLine) {
    setSyncMessage(t`Hors ligne. Tes nouvelles parties arriveront avec Internet.`);
    return;
  }
  if (checkedRecently()) {
    schedule(lastRequest + SYNC.minInterval - Date.now());
    return;
  }

  running = true;
  lastRequest = Date.now();
  setSyncMessage(t`Recherche de nouvelles parties…`);
  const known = new Set(games.keys());
  let error = null;
  try {
    for (const month of await monthsToRefresh()) (await loadMonth(player(), month)).forEach(addGame);
    if (!known.size) emit('games');
    // Premier lancement : quelques mois tout de suite, le reste viendra tranquillement (history.js).
    for (const month of pastMonths().slice(0, SYNC.firstMonths)) {
      if (games.size >= STATS.minimum || (await storage.get(`mois/${month}`))) break;
      (await loadMonth(player(), month)).forEach(addGame);
      emit('games');
    }
  } catch (e) {
    error = e;
  }
  running = false;

  const fresh = [...games.values()].filter((game) => !known.has(game.id)).sort(byDate);
  // Délai réel de chess.com, essais compris : utile pour savoir à quoi s'attendre.
  const wait = known.size && fresh.length ? Math.round((Date.now() - fresh[0].end) / 60_000) : 0;
  const lag = wait > 0 && wait < 120 ? t`, reçue ${wait} min après la fin` : '';
  const count = fresh.length ? t`${fresh.length} nouvelle${plural(fresh.length)}` : t`Rien de nouveau`;
  setSyncMessage(error ? error.message : t`${count}${lag}, vérifié à ${formatTime(Date.now())}.`);
  if (fresh.length) {
    emit('games');
    if (known.size) emit('newGame', fresh[0]); // pas d'avis au tout premier chargement
  }
  if (!error) fillHistory();
  if (!error && !document.hidden && retries < SYNC.retryMinutes.length) {
    schedule(SYNC.retryMinutes[retries++] * 60_000);
  }
}

function schedule(delay) {
  timer = setTimeout(() => refresh({ isRetry: true }), delay);
}

/** Première recherche, puis une à chaque retour dans l'appli. */
export function startSync() {
  const onVisibility = () => {
    if (!document.hidden) return refresh();
    clearTimeout(timer);
    stopFilling();
  };
  document.addEventListener('visibilitychange', onVisibility);
  addEventListener('pageshow', (event) => event.persisted && onVisibility());
  addEventListener('online', () => refresh());
  refresh();
}
