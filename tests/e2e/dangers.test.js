// Menaces cachées : flèches violettes sur les échiquiers, alerte discrète contre l'ordinateur, exercices.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeGame, makeHistory } from '../games.js';
import { openApp } from './helpers.js';

// La dame noire peut venir en b6, puis mater en f2 avec l'aide du cavalier.
const FEN = 'rnbqkb1r/pp2pppp/2pp4/3P4/2P1n3/5NP1/PP3P1P/RNBQKB1R w KQkq - 0 7';
const ON_BOARD = `libre-${FEN.replaceAll(' ', '_')}`;
const arrows = (page, board) =>
  page.$$eval(`${board} [data-arrow=danger]`, (found) => found.map((arrow) => arrow.dataset.move));

test('une menace cachée se montre toute seule, et l’alerte se coupe dans les réglages', async () => {
  const app = await openApp();
  const { page } = app;
  await app.go(ON_BOARD);
  await app.waitText(
    '.demo .danger',
    /Sa dame peut venir en b6, puis mater en f2 avec l'aide de son cavalier/,
  );
  assert.deepEqual(await arrows(page, '.demo'), ['d8b6', 'b6f2', 'e4f2']);
  await page.click('.demo .danger'); // un appui cache les flèches, un autre les remontre
  assert.deepEqual(await arrows(page, '.demo'), []);
  await page.click('.demo .danger');
  assert.equal((await arrows(page, '.demo')).length, 3);

  await app.go('reglages');
  await page.click('[data-radar]');
  assert.equal(await page.getAttribute('[data-radar]', 'aria-checked'), 'false');
  await app.go(ON_BOARD);
  await page.waitForSelector('.demo [data-s=e4]');
  assert.equal(await page.locator('.danger').count(), 0);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('contre l’ordinateur, l’alerte prévient sans rien montrer', async () => {
  const app = await openApp();
  const { page } = app;
  await app.go(ON_BOARD);
  await page.click('[data-act=play]');
  await app.waitText('#pDanger', /Regarde bien/);
  assert.deepEqual(await arrows(page, '#pBoard'), []);
  await page.click('#pDanger button');
  await app.waitText('#pDanger', /mater en f2/);
  assert.equal((await arrows(page, '#pBoard')).length, 3);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('« Menaces cachées » : trouver la pièce qui menace, puis jouer', async () => {
  // Après 6. h3, la dame noire peut venir en b6 et mater en f2 avec l'aide du cavalier.
  const game = makeGame({ id: 'menace', moves: 'd4 d6 c4 Nf6 Nf3 c6 g3 Ne4 d5 Nd7 h3 Qb6 a3 Qxf2#' });
  const app = await openApp({ months: { '2026/12': [...makeHistory(), game] } });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('seance-menaces');
  await app.waitText('#xHead', /Quelle pièce te menace/);
  await page.click('[data-act=hint]');
  await app.waitText('#xText', /Il vise la case surlignée/);
  await page.click('[data-act=threat]');
  await app.waitText('#xHead', /Voilà la menace/);
  assert.ok((await arrows(page, '#xBoard')).length);
  await page.click('[data-act=solution]');
  await app.waitText('#xHead', /La solution/);
  await page.waitForSelector('[data-act=next]');
  assert.deepEqual(app.errors, []);
  await app.close();
});
