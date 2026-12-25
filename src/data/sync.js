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
let failures = 0; // échecs de suite, faute de réseau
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
  if (!isRetry) retries = failures = 0;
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
  const at = formatTime(Date.now());
  setSyncMessage(
    error
      ? error.message
      : fresh.length
        ? t`${fresh.length} nouvelle${plural(fresh.length)}${lag}, vérifié à ${at}.`
        : t`Rien de nouveau chez chess.com, vérifié à ${at}. Je continue de chercher.`,
  );
  if (fresh.length) {
    emit('games');
    if (known.size) emit('newGame', fresh[0]); // pas d'avis au tout premier chargement
  }
  if (!error) fillHistory();
  if (document.hidden) return; // le retour dans l'appli relancera la recherche
  if (error?.isNetwork) {
    // Rien n'est arrivé à chess.com : pas besoin d'attendre la minute. Les essais s'espacent si la coupure dure.
    lastRequest = 0;
    schedule(SYNC.retryOffline * ++failures);
    return;
  }
  failures = 0;
  // Refus : la requête suivante n'est tentée qu'après la pause, voir chesscom.js.
  schedule((SYNC.retryMinutes[retries++] ?? SYNC.retryMinutes.at(-1)) * 60_000);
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
  addEventListener('focus', () => refresh()); // iOS n'annonce pas toujours le retour autrement
  refresh();
}
