// Ouvre l'appli dans un vrai navigateur, à la taille d'un iPhone, avec un faux chess.com.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { OWNER as USERNAME } from '../../src/config.js';
import { serve } from '../../tools/serve.mjs';

// require() trouve aussi un Playwright installé globalement.
const { chromium } = createRequire(import.meta.url)('playwright');

export const fingerprint = (id) => createHash('sha256').update(id).digest('hex').slice(0, 16);

/**
 * @param {object} options
 * @param {Record<string, object[]>} options.months parties de l'utilisateur, par mois « 2026/12 »
 * @param {Record<string, object[]>} options.rivals parties d'autres joueurs, par pseudo en minuscules
 * @param {object} options.stats bilan précalculé : { [identifiant]: [[demi-coup, type], …] }
 * @param {object[]} options.problems seuls problèmes proposés, voir src/chess/problems.js ; null : les vrais
 * @param {string} options.player joueur déjà choisi, '' pour le premier lancement
 * @param {'fr'|'ar'} options.language langue déjà choisie
 * @param {'allow'|'block'} options.serviceWorkers 'allow' pour essayer le mode hors ligne
 * @param {string} options.now date simulée au chargement
 */
export async function openApp({
  months = {},
  rivals = {},
  stats = {},
  problems = [],
  now = '2026-12-22T12:00:00Z',
  serviceWorkers = 'block',
  player = USERNAME,
  language = '',
} = {}) {
  const { server, port } = await serve();
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers,
    timezoneId: 'Europe/Paris',
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  if (player) {
    await context.addInitScript((name) => (localStorage.joueur ??= JSON.stringify(name)), player);
  }
  if (language) await context.addInitScript((id) => (localStorage.langue ??= id), language);
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  await page.clock.install({ time: new Date(now) });

  const app = { page, months, requests: [], errors: [], status: 200, url: `http://127.0.0.1:${port}/` };
  page.on('pageerror', (error) => app.errors.push(error.message));

  await context.route('https://api.chess.com/**', (route) => {
    const [, wanted] =
      route
        .request()
        .url()
        .match(/player\/([^/]+)$/) || [];
    if (wanted) {
      const isKnown = rivals[wanted];
      return route.fulfill({
        status: isKnown ? 200 : 404,
        headers: { 'access-control-allow-origin': '*' },
        json: isKnown
          ? {
              url: `https://www.chess.com/member/${wanted.toUpperCase()}`,
              joined: Date.UTC(2026, 9, 5) / 1000,
            }
          : {},
      });
    }
    const [, player, month] = route
      .request()
      .url()
      .match(/player\/([^/]+)\/games\/(.+)$/);
    app.requests.push(`${player} ${month}`);
    if (app.isFrozen) return new Promise(() => {});
    const games = player === USERNAME.toLowerCase() ? app.months[month] : rivals[player];
    return route.fulfill({
      status: app.status,
      headers: { 'access-control-allow-origin': '*' },
      json: { games: games || [] },
    });
  });
  const hashed = Object.fromEntries(Object.entries(stats).map(([id, errors]) => [fingerprint(id), errors]));
  await context.route('**/data/decembre-2026.json*', (route) => route.fulfill({ json: hashed }));

  if (problems) {
    await context.route('**/data/problemes/**', (route) =>
      route.fulfill({ json: route.request().url().includes('index.json') ? { 900: 1 } : problems }),
    );
  }

  /** Coupe le réseau pour de bon, serveur compris. */
  app.cut = async () => {
    server.close();
    server.closeAllConnections();
    await context.setOffline(true);
  };

  /** Change d'écran, comme le ferait un lien. */
  app.go = (hash) => page.evaluate((value) => (location.hash = value), hash);
  app.text = async (selector) => (await page.innerText(selector)).replace(/\s+/g, ' ');
  app.waitText = (selector, pattern) =>
    page.waitForFunction(
      ([query, source]) => new RegExp(source).test(document.querySelector(query)?.innerText || ''),
      [selector, pattern.source],
    );
  /** Touche des cases d'un échiquier. */
  app.tap = async (board, ...squares) => {
    for (const square of squares) await page.click(`${board} [data-s="${square}"]`);
  };
  /** Quitte l'appli puis y revient après un moment. */
  app.leaveAndReturn = async (minutes) => {
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.clock.fastForward(minutes * 60_000);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
  };
  app.close = async () => {
    await browser.close();
    server.close();
  };
  await page.goto(app.url);
  return app;
}
