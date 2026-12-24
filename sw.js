// Mode hors ligne : garde l'appli sur l'appareil et la sert sans réseau.
//
// Trois réserves :
//   v2-appli-<version>  page, modules, styles, leçons et exercices ; refaite à chaque version
//   v2-moteur-…         Stockfish, gardé d'une version à l'autre (7 Mo) ; remplie par src/data/offline.js
//   v2-problemes-…      paquets de problèmes, gardés aussi ; remplie par src/data/offline.js
// Changer le nom des deux dernières (ici et dans src/config.js) si leurs fichiers changent.
//
// La page vient du réseau dès qu'il répond : une nouvelle version arrive donc à l'ouverture suivante.

// Ces lignes sont écrites par tools/version.mjs.
/* versions:start */
const VERSION = 40;
const FILES = [
  './style.css?v=40',
  './icon.png',
  './vendor/pieces.svg',
  './themes/v2/hero.svg',
  './themes/v2/nunito.woff2',
  './themes/v2/theme.css?v=40',
  './vendor/stockfish/stockfish.js',
  './data/decembre-2026.json',
  './data/exercices.json',
  './data/noms-ouvertures.json',
  './data/repliques.json',
  './data/suites.json',
  './src/app.js?v=40',
  './src/background.js?v=40',
  './src/bar.js?v=40',
  './src/board.js?v=40',
  './src/chart.js?v=40',
  './src/chess/analysis.js?v=40',
  './src/chess/book.js?v=40',
  './src/chess/characters.js?v=40',
  './src/chess/clock.js?v=40',
  './src/chess/conversion.js?v=40',
  './src/chess/dangers.js?v=40',
  './src/chess/defence.js?v=40',
  './src/chess/engine.js?v=40',
  './src/chess/evaluations.js?v=40',
  './src/chess/explore.js?v=40',
  './src/chess/habits.js?v=40',
  './src/chess/lines.js?v=40',
  './src/chess/mistakes.js?v=40',
  './src/chess/openings.js?v=40',
  './src/chess/opponent.js?v=40',
  './src/chess/pace.js?v=40',
  './src/chess/problems.js?v=40',
  './src/chess/repertoire.js?v=40',
  './src/chess/rival.js?v=40',
  './src/chess/scouting.js?v=40',
  './src/chess/session.js?v=40',
  './src/chess/stats.js?v=40',
  './src/chess/suites.js?v=40',
  './src/chess/themes.js?v=40',
  './src/chess/trends.js?v=40',
  './src/chess/why.js?v=40',
  './src/chess/words.js?v=40',
  './src/config.js?v=40',
  './src/data/activity.js?v=40',
  './src/data/chesscom.js?v=40',
  './src/data/collection.js?v=40',
  './src/data/compact.js?v=40',
  './src/data/history.js?v=40',
  './src/data/level.js?v=40',
  './src/data/local.js?v=40',
  './src/data/offline.js?v=40',
  './src/data/player.js?v=40',
  './src/data/problemRecord.js?v=40',
  './src/data/progress.js?v=40',
  './src/data/savedSession.js?v=40',
  './src/data/skills.js?v=40',
  './src/data/speed.js?v=40',
  './src/data/storage.js?v=40',
  './src/data/sync.js?v=40',
  './src/data/trophies.js?v=40',
  './src/dom.js?v=40',
  './src/fun.js?v=40',
  './src/games/hanging.js?v=40',
  './src/games/legend.js?v=40',
  './src/games/legendGames.js?v=40',
  './src/games/memory.js?v=40',
  './src/games/squares.js?v=40',
  './src/games/stars.js?v=40',
  './src/games/verdict.js?v=40',
  './src/i18n.js?v=40',
  './src/i18n/ar.js?v=40',
  './src/insights.js?v=40',
  './src/moveInput.js?v=40',
  './src/period.js?v=40',
  './src/radar.js?v=40',
  './src/skin.js?v=40',
  './src/state.js?v=40',
  './src/staticText.js?v=40',
  './src/steps.js?v=40',
  './src/views/arcade.js?v=40',
  './src/views/defence.js?v=40',
  './src/views/errors.js?v=40',
  './src/views/explorer.js?v=40',
  './src/views/free.js?v=40',
  './src/views/game.js?v=40',
  './src/views/home.js?v=40',
  './src/views/importDialog.js?v=40',
  './src/views/language.js?v=40',
  './src/views/learn.js?v=40',
  './src/views/list.js?v=40',
  './src/views/opponents.js?v=40',
  './src/views/play.js?v=40',
  './src/views/player.js?v=40',
  './src/views/practice.js?v=40',
  './src/views/problems.js?v=40',
  './src/views/profile.js?v=40',
  './src/views/progress.js?v=40',
  './src/views/rush.js?v=40',
  './src/views/seats.js?v=40',
  './src/views/settings.js?v=40',
  './src/views/subnav.js?v=40',
  './src/views/trophies.js?v=40',
  './src/views/winning.js?v=40',
  './vendor/chess.js?v=40',
];
/* versions:end */

// Toutes les réserves de cette version commencent par « v2- » : celles de la première, qui peut vivre à côté,
// ne sont jamais touchées.
const PREFIX = 'v2-';
const KEPT = ['v2-moteur-18', 'v2-problemes-2'];
const CURRENT = `${PREFIX}appli-${VERSION}`;
const PAGE_TIMEOUT = 3000; // au-delà, un réseau trop lent passe derrière la page gardée

self.addEventListener('install', (event) => {
  event.waitUntil(store());
  self.skipWaiting();
});

/** Tout ou rien : si un fichier manque, l'ancienne version reste en place et l'essai recommence plus tard. */
async function store() {
  const page = await fetch('./', { cache: 'reload' });
  // Juste après une mise en ligne, le serveur peut encore donner l'ancienne page.
  if (!(await page.clone().text()).includes(`src/app.js?v=${VERSION}"`)) throw new Error('page périmée');
  const cache = await caches.open(CURRENT);
  await cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })));
  await cache.put('./', page);
}

self.addEventListener('activate', (event) => {
  event.waitUntil(clean().then(() => self.clients.claim()));
});

async function clean() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(PREFIX) && name !== CURRENT && !KEPT.includes(name));
  await Promise.all(old.map((name) => caches.delete(name)));
}

/** La page le demande à chaque ouverture : une réserve effacée (place manquante, autre version) est refaite. */
self.addEventListener('message', (event) => {
  if (event.data !== 'verifier') return;
  event.waitUntil(
    caches
      .has(CURRENT)
      .then((isThere) => isThere || store())
      .catch(() => {}),
  );
});

/** Cherche seulement dans nos réserves : la première version a aussi les siennes à cette adresse. */
async function kept(request) {
  for (const name of [CURRENT, ...KEPT]) {
    const found = (await caches.has(name)) && (await (await caches.open(name)).match(request));
    if (found) return found;
  }
  return undefined;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(request.mode === 'navigate' ? openPage(request) : openFile(request));
});

const openFile = async (request) => (await kept(request)) || fetch(request);

async function openPage(request) {
  const page = await kept('./');
  if (!page) return fetch(request);
  const late = new Promise((resolve) => setTimeout(resolve, PAGE_TIMEOUT, page));
  const fresh = fetch(request).then(
    (response) => (response.ok ? response : page),
    () => page,
  );
  return Promise.race([fresh, late]);
}
