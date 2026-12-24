// Piques en darija et sons : ils arrivent au bon moment et se coupent d'un geste.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LINES } from '../../src/fun.js';
import { openApp } from './helpers.js';

// Le même deux fois : un problème raté n'est plus proposé.
const PROBLEMS = ['tours', 'tours-2'].map((id) => [
  id,
  '3k4/8/R7/7R/8/8/8/4K3 b - - 0 1',
  'd8e8 h5h7 e8d8 a6a8',
  900,
  'mateIn2 endgame',
]);

/** Répliques en lettres latines : les Marocains qui choisissent l'arabe les ont en lettres arabes. */
const latin = (kind) => LINES[kind].map(([line]) => line);

/** Compte les notes jouées, sans rien entendre. */
const countNotes = (page) =>
  page.addInitScript(() => {
    globalThis.notes = 0;
    const { start } = OscillatorNode.prototype;
    OscillatorNode.prototype.start = function (...args) {
      globalThis.notes++;
      return start.apply(this, args);
    };
  });

const missProblem = async (app) => {
  await app.go('problemes');
  await app.page.click('details:has([data-theme=mateIn2]) summary');
  await app.page.click('[data-theme=mateIn2]');
  await app.waitText('#qPanel', /À toi de jouer/);
  await app.tap('#qBoard', 'h5', 'h1');
  await app.waitText('#qPanel', /Pas celui-là/);
};

test('une erreur fait réagir l’appli, le bouton du haut coupe tout et s’en souvient', async () => {
  const app = await openApp({ problems: PROBLEMS });
  const { page } = app;
  await countNotes(page);
  await page.reload();
  await missProblem(app);
  assert.ok(latin('mistake').includes(await page.textContent('#joke')));
  assert.ok(await page.isVisible('#joke'));
  assert.ok((await page.evaluate(() => globalThis.notes)) > 0, 'un son est joué');
  await page.clock.runFor(5000); // une longue réplique reste un peu plus
  assert.ok(await page.isHidden('#joke'), 'la pique s’efface seule');

  await page.click('#fun');
  assert.equal(await page.getAttribute('#fun', 'aria-pressed'), 'false');
  await page.reload();
  await missProblem(app);
  assert.ok(await page.isHidden('#joke'));
  assert.equal(await page.evaluate(() => globalThis.notes), 0);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('piques et sons se règlent séparément', async () => {
  const app = await openApp({ problems: PROBLEMS });
  const { page } = app;
  await countNotes(page);
  await page.reload();
  await app.go('reglages');
  await page.click('[role=switch][data-fun=sounds]');
  assert.equal(await page.getAttribute('[data-fun=sounds]', 'aria-checked'), 'false');
  assert.equal(await page.getAttribute('[data-fun=jokes]', 'aria-checked'), 'true');
  const before = await page.evaluate(() => globalThis.notes);
  await missProblem(app);
  assert.ok(await page.isVisible('#joke'));
  assert.equal(await page.evaluate(() => globalThis.notes), before);
  await app.close();
});

test('coupé d’office pour les autres joueurs', async () => {
  const app = await openApp({ player: 'BOB' });
  await app.page.waitForSelector('#fun[aria-pressed=false]');
  await app.go('reglages');
  assert.equal(await app.page.getAttribute('[data-fun=jokes]', 'aria-checked'), 'false');
  await app.close();
});

test('contre l’ordinateur, une gaffe est relevée', async () => {
  const app = await openApp();
  const { page } = app;
  await app.waitText('#info', /vérifié/);
  await page.evaluate(async () => {
    const { storage } = await import('./src/data/storage.js');
    await storage.set('jeu', { fen: '3r2k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', side: 'w', level: 1 });
  });
  await app.go('jouer');
  await app.waitText('#pBar', /^\d+ %/);
  await app.tap('#pBoard', 'd1', 'd6'); // la dame se met en prise
  await page.clock.runFor(700);
  await page.waitForFunction(
    (lines) => lines.includes(document.querySelector('#joke').textContent),
    latin('blunder'),
  );
  assert.deepEqual(app.errors, []);
  await app.close();
});
