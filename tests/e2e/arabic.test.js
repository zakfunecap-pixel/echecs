// L'appli en arabe : la langue se choisit au premier lancement ou à l'accueil, et tous les écrans suivent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINES } from '../../src/fun.js';
import { LEGENDS } from '../../src/games/legendGames.js';
import { makeGame, makeHistory, QUEEN_BLUNDER } from '../games.js';
import { openApp } from './helpers.js';

const NAMES =
  /chess\.com|Stockfish|GPLv3|Nunito|OFL|Cburnett|CC BY-SA|CC0|Lichess|PGN|Alice|Bruno|Chloe|David|BOB|Smarter_93|Safari|iPhone|Français/g;

/** Mots en lettres latines encore à l'écran, hors noms propres et cases. */
const latinWords = async (page) => {
  let text = await page.evaluate(() => document.body.innerText);
  for (const { who } of LEGENDS) text = text.replaceAll(who, ''); // les noms des champions restent tels quels
  return [...new Set(text.replace(NAMES, '').match(/[A-Za-zÀ-ÖØ-öø-ÿ]{2,}/g) || [])];
};

test('un ami choisit l’arabe au premier lancement, joue, puis revient au français', async () => {
  const bob = [makeGame({ id: 'gaffe', username: 'BOB', opponent: 'Alice', moves: QUEEN_BLUNDER })];
  const app = await openApp({ player: '', rivals: { bob } });
  const { page } = app;
  await app.waitText('#who', /Quel est ton pseudo/);
  await page.click('#who [data-language=ar]');
  await app.waitText('#who', /ما هو اسم حسابك/);
  assert.equal(await page.getAttribute('html', 'dir'), 'rtl');
  assert.equal(await page.getAttribute('#who [data-fun=jokes]', 'aria-checked'), 'true');
  assert.deepEqual(await latinWords(page), []);
  await page.fill('#whoName', 'bob');
  await page.click('#whoGo');
  await app.waitText('#page', /Alice/);
  assert.deepEqual(await latinWords(page), []);

  // L'échiquier garde son sens : a1 en bas à gauche.
  await app.go('g-gaffe');
  await app.waitText('#game', /لماذا خسرت/);
  const [a1, h8] = await Promise.all(
    ['a1', 'h8'].map((square) => page.locator(`#board [data-s=${square}]`).boundingBox()),
  );
  assert.ok(a1.x < h8.x && a1.y > h8.y);
  assert.match(await app.text('#verdict'), /الملكة/);
  assert.deepEqual(await latinWords(page), []);

  // Une gaffe contre l'ordinateur : la pique est en lettres arabes.
  await page.evaluate(async () => {
    const { storage } = await import('./src/data/storage.js');
    await storage.set('jeu', { fen: '3r2k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', side: 'w', level: 1 });
  });
  await app.go('jouer');
  await app.waitText('#pBar', /^\d+ %/);
  await app.tap('#pBoard', 'd1', 'd6');
  await page.clock.runFor(700);
  await page.waitForFunction(
    (lines) => lines.includes(document.querySelector('#joke').textContent),
    LINES.blunder.map(([, arabic]) => arabic),
  );

  await app.go('reglages');
  await page.click('#page [data-language=fr]');
  await app.waitText('#page', /Partager l’appli/);
  assert.equal(await page.getAttribute('html', 'dir'), 'ltr');
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('aucun écran ne garde de français', async () => {
  const history = makeHistory();
  const app = await openApp({ language: 'ar', months: { '2026/12': history }, problems: null });
  const { page } = app;
  await app.waitText('#page', /Alice|Bruno|Chloe|David/);
  const screens =
    'parties adversaires adversaire-Alice erreurs erreurs-pieces apprendre apprendre-ouvertures apprendre-tactique apprendre-strategie apprendre-finales apprendre-exercices ouvertures ouverture-gambit-dame defense gagner lecon-fourchette problemes eclair profil progres temps jouer libre reglages trophees jeux jeu-prise jeu-etoiles jeu-cases jeu-memoire jeu-avis jeu-legende jeu-legende-opera problemes-parcours problemes-jour problemes-etape-1';
  const left = {};
  for (const screen of screens.split(' ')) {
    await app.go(screen);
    await page.waitForTimeout(300);
    const words = await latinWords(page);
    if (words.length) left[screen] = words;
  }
  assert.deepEqual(left, {});
  assert.deepEqual(app.errors, []);
  await app.close();
});
