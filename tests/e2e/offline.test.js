// Mode hors ligne : tout s'ouvre et fonctionne sans réseau, et une nouvelle version se signale.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { makeHistory } from '../games.js';
import { openApp } from './helpers.js';

test('sans réseau : parties, analyse, problèmes, série éclair et ordinateur', async () => {
  const app = await openApp({
    months: { '2026/12': makeHistory() },
    problems: null,
    serviceWorkers: 'allow',
  });
  const { page } = app;
  await app.go('reglages');
  await app.waitText('#page', /Prêt : tu peux tout utiliser sans Internet/);
  await app.cut();
  await page.reload();
  await app.waitText('#page', /Prêt : tu peux tout utiliser/);
  await app.go('');
  await app.waitText('#page', /Ta dernière partie/);

  for (const theme of ['suite', 'fork', 'smotheredMate', 'caro-kann']) {
    await app.go(`problemes-${theme}`);
    await app.waitText('#qPanel', /À toi de jouer/);
  }

  await app.go('#eclair');
  await page.click('[data-act=start]');
  await page.waitForSelector('#rBoard:not([hidden]) [data-s=e4]');
  await page.click('#rSteps [data-n=prev]');
  await page.click('#rSteps [data-n=next]');

  await app.go('#jouer');
  await page.click('#sGo');
  await app.waitText('#pState', /À toi/); // le moteur est lu dans la réserve
  await app.tap('#pBoard', 'e2', 'e4');
  await page.waitForFunction(() => document.querySelectorAll('#pMoves .chip').length >= 2);
  await page.click('#pSteps [data-n=prev]');
  await app.waitText('#table', /Revenir à la position/);
  await page.click('#pNow');

  // L'autre langue est déjà dans la réserve.
  await app.go('reglages');
  await page.click('#page [data-language=ar]');
  await app.waitText('#page', /الإعدادات|المظهر/);

  assert.deepEqual(app.errors, []);
  await app.close();
});

test('une version plus récente se signale, puis s’ouvre', async () => {
  const app = await openApp({ problems: null, serviceWorkers: 'allow' });
  const { page } = app;
  await app.go('reglages');
  await app.waitText('#page', /Prêt : tu peux tout utiliser/);
  await app.go('');
  await app.waitText('#page', /Ton programme/);
  const files = ['sw.js', 'index.html'].map((name) => new URL(`../../${name}`, import.meta.url));
  const before = files.map((file) => readFileSync(file, 'utf8'));
  try {
    files.forEach((file, i) =>
      writeFileSync(
        file,
        before[i].replace(/\?v=\d+/g, '?v=9999').replace(/VERSION = \d+/, 'VERSION = 9999'),
      ),
    );
    await app.leaveAndReturn(5);
    await app.waitText('#page', /Nouvelle version prête/);
    await page.click('[data-act=update]');
    await page.waitForFunction(() => document.querySelector('script[src*="v=9999"]'));
    await app.waitText('#page', /Ton programme/);
    assert.doesNotMatch(await app.text('#page'), /Nouvelle version/);
  } finally {
    files.forEach((file, i) => writeFileSync(file, before[i]));
  }
  assert.deepEqual(app.errors, []);
  await app.close();
});
