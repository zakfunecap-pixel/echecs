// Partie contre l'ordinateur.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openApp } from './helpers.js';

const store = (app, key, value) =>
  app.page.evaluate(
    async ([name, data]) => {
      const { storage } = await import('./src/data/storage.js');
      await storage.set(name, data);
    },
    [key, value],
  );

test('joue, annule, demande un indice, reprend après fermeture, abandonne puis analyse', async () => {
  const app = await openApp();
  const { page } = app;
  await page.click('[data-tab=jouer]');
  await page.click('#sGo');
  await app.tap('#pBoard', 'e2', 'e4');
  await page.clock.runFor(600);
  await app.waitText('#pMoves', /^1\.\s*e4\s+\S+$/);
  await app.waitText('#pState', /À toi/);
  await page.click('#pHint');
  await page.waitForSelector('#pBoard > svg');
  const moves = await app.text('#pMoves');

  await page.reload();
  await app.waitText('#pMoves', /^1\.\s*e4/);
  assert.equal(await app.text('#pMoves'), moves);
  await page.click('#pUndo');
  assert.equal(await app.text('#pMoves'), '');

  await app.tap('#pBoard', 'd2', 'd4');
  await page.clock.runFor(600);
  await app.waitText('#pState', /À toi/);
  await page.click('#pResign');
  await page.click('#pResign');
  await app.waitText('#pState', /Perdu : abandon/);
  await page.click('#pReview');
  await app.waitText('#why', /précision/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('promotion au choix, puis mat reconnu', async () => {
  const app = await openApp();
  const { page } = app;
  await app.waitText('#info', /vérifié/);
  await store(app, 'jeu', { fen: '7k/P7/7K/8/8/8/8/8 w - - 0 1', side: 'w', level: 1 });
  await app.go('jouer');
  await app.tap('#pBoard', 'a7', 'a8');
  await page.click('#pBoard [data-p=q]');
  await app.waitText('#pState', /Gagné : mat/);
  assert.match(await app.text('#pMoves'), /a8 \(dame\)/);
  await app.close();
});
