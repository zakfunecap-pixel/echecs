// Mode hors ligne : garde l'appli sur l'appareil et la sert sans réseau.
//
// Trois réserves :
//   appli-<version>  page, modules, styles, leçons et exercices ; refaite à chaque version
//   moteur-…         Stockfish, gardé d'une version à l'autre (7 Mo) ; remplie par src/data/offline.js
//   problemes-…      paquets de problèmes, gardés aussi ; remplie par src/data/offline.js
// Changer le nom des deux dernières (ici et dans src/config.js) si leurs fichiers changent.
//
// La page vient du réseau dès qu'il répond : une nouvelle version arrive donc à l'ouverture suivante.

// Ces lignes sont écrites par tools/version.mjs.
/* versions:start */
const VERSION = 34;
const FILES = [
  './style.css?v=34',
  './icon.png',
  './vendor/pieces.svg',
  './themes/recre/hero.svg',
  './themes/recre/nunito.woff2',
  './themes/recre/theme.css?v=34',
  './vendor/stockfish/stockfish.js',
  './data/decembre-2026.json',
  './data/exercices.json',
  './data/noms-ouvertures.json',
  './data/repliques.json',
  './data/suites.json',
  './src/app.js?v=34',
  './src/background.js?v=34',
  './src/bar.js?v=34',
  './src/board.js?v=34',
  './src/chart.js?v=34',
  './src/chess/analysis.js?v=34',
  './src/chess/book.js?v=34',
  './src/chess/clock.js?v=34',
  './src/chess/conversion.js?v=34',
  './src/chess/dangers.js?v=34',
  './src/chess/defence.js?v=34',
  './src/chess/engine.js?v=34',
  './src/chess/evaluations.js?v=34',
  './src/chess/explore.js?v=34',
  './src/chess/habits.js?v=34',
  './src/chess/lines.js?v=34',
  './src/chess/mistakes.js?v=34',
  './src/chess/openings.js?v=34',
  './src/chess/opponent.js?v=34',
  './src/chess/pace.js?v=34',
  './src/chess/problems.js?v=34',
  './src/chess/repertoire.js?v=34',
  './src/chess/rival.js?v=34',
  './src/chess/scouting.js?v=34',
  './src/chess/session.js?v=34',
  './src/chess/stats.js?v=34',
  './src/chess/suites.js?v=34',
  './src/chess/themes.js?v=34',
  './src/chess/trends.js?v=34',
  './src/chess/why.js?v=34',
  './src/chess/words.js?v=34',
  './src/config.js?v=34',
  './src/data/activity.js?v=34',
  './src/data/chesscom.js?v=34',
  './src/data/collection.js?v=34',
  './src/data/compact.js?v=34',
  './src/data/history.js?v=34',
  './src/data/offline.js?v=34',
  './src/data/player.js?v=34',
  './src/data/problemRecord.js?v=34',
  './src/data/progress.js?v=34',
  './src/data/savedSession.js?v=34',
  './src/data/skills.js?v=34',
  './src/data/storage.js?v=34',
  './src/data/sync.js?v=34',
  './src/dom.js?v=34',
  './src/fun.js?v=34',
  './src/i18n.js?v=34',
  './src/i18n/ar.js?v=34',
  './src/insights.js?v=34',
  './src/moveInput.js?v=34',
  './src/period.js?v=34',
  './src/radar.js?v=34',
  './src/state.js?v=34',
  './src/staticText.js?v=34',
  './src/steps.js?v=34',
  './src/views/defence.js?v=34',
  './src/views/errors.js?v=34',
  './src/views/explorer.js?v=34',
  './src/views/free.js?v=34',
  './src/views/game.js?v=34',
  './src/views/home.js?v=34',
  './src/views/importDialog.js?v=34',
  './src/views/language.js?v=34',
  './src/views/learn.js?v=34',
  './src/views/list.js?v=34',
  './src/views/opponents.js?v=34',
  './src/views/play.js?v=34',
  './src/views/player.js?v=34',
  './src/views/practice.js?v=34',
  './src/views/problems.js?v=34',
  './src/views/profile.js?v=34',
  './src/views/progress.js?v=34',
  './src/views/rush.js?v=34',
  './src/views/winning.js?v=34',
  './vendor/chess.js?v=34',
];
/* versions:end */

const KEPT = ['moteur-18', 'problemes-1'];
const CURRENT = `appli-${VERSION}`;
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
  const old = names.filter((name) => name !== CURRENT && !KEPT.includes(name));
  await Promise.all(old.map((name) => caches.delete(name)));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(request.mode === 'navigate' ? openPage(request) : openFile(request));
});

const openFile = async (request) => (await caches.match(request)) || fetch(request);

async function openPage(request) {
  const kept = await caches.match('./');
  if (!kept) return fetch(request);
  const late = new Promise((resolve) => setTimeout(resolve, PAGE_TIMEOUT, kept));
  const fresh = fetch(request).then(
    (response) => (response.ok ? response : kept),
    () => kept,
  );
  return Promise.race([fresh, late]);
}
