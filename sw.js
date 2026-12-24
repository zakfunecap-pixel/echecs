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
const VERSION = 38;
const FILES = [
  './style.css?v=38',
  './icon.png',
  './vendor/pieces.svg',
  './themes/v2/hero.svg',
  './themes/v2/nunito.woff2',
  './themes/v2/theme.css?v=38',
  './vendor/stockfish/stockfish.js',
  './data/decembre-2026.json',
  './data/exercices.json',
  './data/noms-ouvertures.json',
  './data/repliques.json',
  './data/suites.json',
  './src/app.js?v=38',
  './src/background.js?v=38',
  './src/bar.js?v=38',
  './src/board.js?v=38',
  './src/chart.js?v=38',
  './src/chess/analysis.js?v=38',
  './src/chess/book.js?v=38',
  './src/chess/characters.js?v=38',
  './src/chess/clock.js?v=38',
  './src/chess/conversion.js?v=38',
  './src/chess/dangers.js?v=38',
  './src/chess/defence.js?v=38',
  './src/chess/engine.js?v=38',
  './src/chess/evaluations.js?v=38',
  './src/chess/explore.js?v=38',
  './src/chess/habits.js?v=38',
  './src/chess/lines.js?v=38',
  './src/chess/mistakes.js?v=38',
  './src/chess/openings.js?v=38',
  './src/chess/opponent.js?v=38',
  './src/chess/pace.js?v=38',
  './src/chess/problems.js?v=38',
  './src/chess/repertoire.js?v=38',
  './src/chess/rival.js?v=38',
  './src/chess/scouting.js?v=38',
  './src/chess/session.js?v=38',
  './src/chess/stats.js?v=38',
  './src/chess/suites.js?v=38',
  './src/chess/themes.js?v=38',
  './src/chess/trends.js?v=38',
  './src/chess/why.js?v=38',
  './src/chess/words.js?v=38',
  './src/config.js?v=38',
  './src/data/activity.js?v=38',
  './src/data/chesscom.js?v=38',
  './src/data/collection.js?v=38',
  './src/data/compact.js?v=38',
  './src/data/history.js?v=38',
  './src/data/level.js?v=38',
  './src/data/local.js?v=38',
  './src/data/offline.js?v=38',
  './src/data/player.js?v=38',
  './src/data/problemRecord.js?v=38',
  './src/data/progress.js?v=38',
  './src/data/savedSession.js?v=38',
  './src/data/skills.js?v=38',
  './src/data/speed.js?v=38',
  './src/data/storage.js?v=38',
  './src/data/sync.js?v=38',
  './src/data/trophies.js?v=38',
  './src/dom.js?v=38',
  './src/fun.js?v=38',
  './src/games/hanging.js?v=38',
  './src/games/legend.js?v=38',
  './src/games/legendGames.js?v=38',
  './src/games/memory.js?v=38',
  './src/games/squares.js?v=38',
  './src/games/stars.js?v=38',
  './src/games/verdict.js?v=38',
  './src/i18n.js?v=38',
  './src/i18n/ar.js?v=38',
  './src/insights.js?v=38',
  './src/moveInput.js?v=38',
  './src/period.js?v=38',
  './src/radar.js?v=38',
  './src/skin.js?v=38',
  './src/state.js?v=38',
  './src/staticText.js?v=38',
  './src/steps.js?v=38',
  './src/views/arcade.js?v=38',
  './src/views/defence.js?v=38',
  './src/views/errors.js?v=38',
  './src/views/explorer.js?v=38',
  './src/views/free.js?v=38',
  './src/views/game.js?v=38',
  './src/views/home.js?v=38',
  './src/views/importDialog.js?v=38',
  './src/views/language.js?v=38',
  './src/views/learn.js?v=38',
  './src/views/list.js?v=38',
  './src/views/opponents.js?v=38',
  './src/views/play.js?v=38',
  './src/views/player.js?v=38',
  './src/views/practice.js?v=38',
  './src/views/problems.js?v=38',
  './src/views/profile.js?v=38',
  './src/views/progress.js?v=38',
  './src/views/rush.js?v=38',
  './src/views/seats.js?v=38',
  './src/views/settings.js?v=38',
  './src/views/subnav.js?v=38',
  './src/views/trophies.js?v=38',
  './src/views/winning.js?v=38',
  './vendor/chess.js?v=38',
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
