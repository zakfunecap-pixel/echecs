// Les repères d'un site de jeu en ligne : glisser les pièces, joueurs autour de l'échiquier, pendule, revanche, style.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeGame, QUEEN_BLUNDER } from '../games.js';
import { openApp } from './helpers.js';

/** Fait glisser une pièce d'une case à l'autre, à la souris. */
async function drag(page, board, from, to) {
  for (const [square, action] of [
    [from, 'down'],
    [to, 'up'],
  ]) {
    const { x, y, width } = await page.locator(`${board} [data-s="${square}"]`).boundingBox();
    await page.mouse.move(x + width / 2, y + width / 2, { steps: 4 });
    await page.mouse[action]();
  }
}

async function startGame(app, minutes = 0) {
  await app.page.click('[data-tab=jouer]');
  await app.page.click(`#sClock [data-minutes="${minutes}"]`);
  await app.page.click('#sGo');
  await app.waitText('#pState', /À toi/);
}

async function playAndWait(app, from, to) {
  await drag(app.page, '#pBoard', from, to);
  await app.waitText('#pState', /réfléchit/);
  await app.page.clock.runFor(1000);
  await app.waitText('#pState', /À toi/);
}

test('une pièce se joue en la faisant glisser, un coup interdit la laisse en place', async () => {
  const app = await openApp();
  const { page } = app;
  await startGame(app);
  await drag(page, '#pBoard', 'e2', 'e6');
  assert.equal(await app.text('#pMoves'), '');
  assert.equal(await page.locator('.ghost').count(), 0);
  assert.equal(await page.locator('#pBoard .sel[data-s=e2]').count(), 1, 'la pièce reste choisie');
  await app.tap('#pBoard', 'e4'); // un appui termine le coup
  await page.clock.runFor(1000);
  await app.waitText('#pState', /À toi/);
  await drag(page, '#pBoard', 'd2', 'd3');
  await app.waitText('#pMoves', /e4[\s\S]*2\.\s*d3/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('la pendule descend, fait perdre au temps, et la revanche change de couleur', async () => {
  const app = await openApp();
  const { page } = app;
  await startGame(app, 3);
  assert.match(await app.text('#pSelf'), /Smarter_93 3:00/);
  await page.clock.runFor(5000);
  assert.match(await app.text('#pSelf'), /3:00/, 'elle attend le premier coup de chacun');
  await playAndWait(app, 'e2', 'e4');
  await page.clock.runFor(10_000);
  assert.match(await app.text('#pSelf'), /2:(4|5)\d/);
  await page.click('[data-tab=accueil]');
  await page.clock.runFor(60_000);
  await page.click('[data-tab=jouer]');
  await app.waitText('#pSelf', /2:(4|5)\d/); // arrêtée hors de la partie
  await page.clock.runFor(180_000);
  await app.waitText('#pState', /Perdu : temps écoulé/);
  await page.click('#pRematch');
  await app.waitText('#pSelf', /3:00/);
  assert.equal(await page.locator('#pSelf .face.b').count(), 1);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('annuler un coup rend le temps, et l’analyse retrouve la pendule', async () => {
  const app = await openApp();
  const { page } = app;
  await startGame(app, 5);
  await playAndWait(app, 'e2', 'e4');
  await page.clock.runFor(30_000);
  await playAndWait(app, 'd2', 'd4');
  assert.match(await app.text('#pSelf'), /4:2\d/);
  await page.click('#pUndo');
  await app.waitText('#pSelf', /5:00|4:59/);
  await playAndWait(app, 'd2', 'd4');
  await page.click('#pResign');
  await page.click('#pResign');
  await page.click('#pReview');
  await app.waitText('#why', /précision/);
  assert.match(await app.text('#self'), /4:5\d|5:00/);
  assert.match(await app.text('#rival'), /Ordinateur/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('partie analysée : pièces prises, note du coup sur l’échiquier, et boutons clairs', async () => {
  const app = await openApp({ months: { '2026/12': [makeGame({ id: 'a', moves: QUEEN_BLUNDER })] } });
  const { page } = app;
  await app.waitText('#lastGame', /tournant/);
  await page.click('#lastGame');
  await app.waitText('#acts', /Voir le bon coup[\s\S]*Ce que je risque/);
  await page.click('#steps [data-n=next]');
  assert.equal(await page.locator('#board .grade.blunder').count(), 1);
  await page.click('#steps [data-n=next]');
  assert.match(await app.text('#rival'), /\+\d/, 'il a pris la dame');
  await app.close();
});

test('l’apparence se change dans les réglages et s’en souvient', async () => {
  const app = await openApp();
  const { page } = app;
  const style = (name) =>
    page.evaluate((key) => getComputedStyle(document.body).getPropertyValue(key).trim(), name);
  await page.click('#settings');
  await app.waitText('#page', /Apparence/);
  const green = await style('--square-dark');
  const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.click('[data-skin=board][data-value=bois]');
  await page.click('[data-skin=look][data-value=sombre]');
  assert.notEqual(await style('--square-dark'), green);
  await page.reload();
  await app.waitText('#page', /Apparence/);
  assert.notEqual(await style('--square-dark'), green);
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), light);
  await page.click('[data-skin=board][data-value=vert]');
  assert.equal(await style('--square-dark'), green);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('revenir dans une séance puis toucher un bouton tout de suite ne casse rien', async () => {
  const app = await openApp({ months: { '2026/12': [makeGame({ id: 'a', moves: QUEEN_BLUNDER })] } });
  const { page } = app;
  await app.waitText('#lastGame', /tournant/);
  await app.go('seance-gaffe');
  await app.waitText('#xPanel', /\S/);
  await app.go('seance-jour');
  await app.waitText('#xPanel', /Ton adversaire joue|À toi/);
  await app.go('');
  await app.waitText('#lastGame', /Alice/);
  await page.evaluate(async () => {
    location.hash = 'seance-jour';
    for (let i = 0; i < 20; i++) {
      for (const button of document.querySelectorAll('#practice button'))
        if (button.offsetParent && !button.disabled) button.click();
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  });
  assert.deepEqual(app.errors, []);
  await app.close();
});
