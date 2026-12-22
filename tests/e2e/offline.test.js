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
  await app.waitText('#page', /Prêt : tu peux tout utiliser sans Internet/);
  await app.cut();
  await page.reload();
  await app.waitText('#page', /Ta dernière partie/);
  await app.waitText('#page', /Prêt : tu peux tout utiliser/);

  await app.go('#problemes');
  for (const theme of ['', 'fork', 'caro-kann']) {
    await page.click(`#qPanel [data-theme="${theme}"]`);
    await app.waitText('#qPanel', /À toi de jouer/);
    await page.click('#back');
    await app.go('#problemes');
  }

  await app.go('#eclair');
  await page.click('[data-act=start]');
  await page.waitForSelector('#rBoard:not([hidden]) [data-s=e4]');
  await page.click('#rPanel [data-act=past]');
  await page.click('#rPanel [data-act=present]');

  await app.go('#jouer');
  await page.click('#sGo');
  await app.waitText('#pState', /À toi/); // le moteur est lu dans la réserve
  await app.tap('#pBoard', 'e2', 'e4');
  await page.waitForFunction(() => document.querySelectorAll('#pMoves .chip').length >= 2);
  await page.click('#pSteps [data-act=past]');
  await app.waitText('#pSteps', /Revenir à la position/);
  await page.click('#pSteps [data-act=now]');

  assert.deepEqual(app.errors, []);
  await app.close();
});

test('une version plus récente se signale, puis s’ouvre', async () => {
  const app = await openApp({ problems: null, serviceWorkers: 'allow' });
  const { page } = app;
  await app.waitText('#page', /Prêt : tu peux tout utiliser/);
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
    await app.waitText('#page', /Prêt : tu peux tout utiliser/);
    assert.doesNotMatch(await app.text('#page'), /Nouvelle version/);
  } finally {
    files.forEach((file, i) => writeFileSync(file, before[i]));
  }
  assert.deepEqual(app.errors, []);
  await app.close();
});
