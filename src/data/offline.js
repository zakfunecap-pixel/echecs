// Mode hors ligne, côté page : installe sw.js, remplit les réserves et dit quand tout est prêt.
//
// iOS peut vider ces réserves s'il manque de place. Tout est donc vérifié à chaque ouverture, et ce qui
// manque est repris.
import { ENGINE_CACHE, ENGINE_FILE, PROBLEMS_CACHE, PROBLEMS_URL } from '../config.js';
import { reservePacks } from '../chess/problems.js';
import { emit } from '../state.js';
import { storage } from './storage.js';

const DEFAULT_RATING = 1000;
const ENGINE_WEIGHT = 40; // le moteur pèse autant que 40 paquets de problèmes ou presque

/**
 * status : 'none' (navigateur incapable), 'loading', 'ready' ou 'missing' (réseau coupé avant la fin)
 * percent : avancement ; size : octets occupés par toute l'appli, 0 si inconnu
 * hasUpdate : une nouvelle version attend la prochaine ouverture
 */
export const offline = { status: 'none', percent: 0, size: 0, hasUpdate: false };

/** Version de la page ouverte, ajoutée à l'adresse des modules par tools/version.mjs. */
const VERSION = Number(new URL(import.meta.url).searchParams.get('v'));

let running = false;

function set(change) {
  const isNew = Object.entries(change).some(([key, value]) => offline[key] !== value);
  Object.assign(offline, change);
  if (isNew) emit('offline');
}

/** Installe l'appli hors ligne. Sans effet si le navigateur ne le permet pas. */
export async function startOffline() {
  if (!navigator.serviceWorker || !globalThis.caches) return;
  navigator.serviceWorker.addEventListener('controllerchange', async () => {
    // La page ouverte peut déjà être la nouvelle : on compare les numéros.
    const kept = (await caches.keys()).map((name) => +name.match(/^v2-appli-(\d+)$/)?.[1] || 0);
    set({ hasUpdate: Math.max(...kept) > VERSION });
  });
  const registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  if (!registration) return; // refusé par le navigateur
  navigator.serviceWorker.ready.then(({ active }) => active?.postMessage('verifier')).catch(() => {});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    registration.update().catch(() => {});
    fillReserves();
  });
  addEventListener('online', fillReserves);
  navigator.storage?.persist?.().catch(() => {}); // demande à iOS de ne pas effacer
  await fillReserves();
}

async function fillReserves() {
  if (running) return;
  running = true;
  try {
    await fill();
  } catch {
    set({ status: 'missing' });
  }
  running = false;
}

async function fill() {
  const engine = await caches.open(ENGINE_CACHE);
  const problems = await caches.open(PROBLEMS_CACHE);
  const rating = (await storage.get('problemes'))?.rating || DEFAULT_RATING;

  const jobs = [];
  if (!(await engine.match(ENGINE_FILE))) jobs.push([engine, ENGINE_FILE, ENGINE_WEIGHT]);
  const packs = await reservePacks(rating);
  for (const url of ['index', ...packs].map((pack) => `${PROBLEMS_URL}${pack}.json`)) {
    if (!(await problems.match(url))) jobs.push([problems, url, 1]);
  }

  const total = jobs.reduce((sum, [, , weight]) => sum + weight, 0);
  if (total && offline.status !== 'ready') set({ status: 'loading', percent: 0 });
  let done = 0;
  for (const [cache, url, weight] of jobs) {
    await cache.add(url);
    done += weight;
    if (offline.status === 'loading') set({ percent: Math.round((100 * done) / total) });
  }
  await navigator.serviceWorker.ready; // la page et ses modules sont gardés aussi
  const { usage = 0 } = (await navigator.storage?.estimate?.().catch(() => null)) || {};
  set({ status: 'ready', percent: 100, size: usage });
}
