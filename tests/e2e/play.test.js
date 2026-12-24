// Partie contre l'ordinateur.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeGame, QUEEN_BLUNDER } from '../games.js';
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
  await app.waitText('#sLevel', /Niveau 8/); // sans classement blitz connu
  await page.click('#sLevel [data-step="1"]');
  await app.waitText('#sLevel', /Niveau 9/);
  await page.click('#sGo');
  await app.tap('#pBoard', 'e2', 'e4');
  await page.clock.runFor(600);
  await app.waitText('#pMoves', /^1\.\s*e4\s+\S+$/);
  await app.waitText('#pState', /À toi/);
  await app.waitText('#pBar', /^\d+ %\s+Blancs\s*Noirs\s+\d+ %$/); // la barre des chances suit la partie
  await page.click('#pHint');
  await page.waitForSelector('#pBoard > svg');
  const moves = await app.text('#pMoves');

  await page.reload();
  await app.waitText('#pMoves', /^1\.\s*e4/);
  assert.equal(await app.text('#pMoves'), moves);
  await app.waitText('#pRival', /niveau 9/);
  await page.click('#pLevel [data-step="1"]'); // plus dur en pleine partie
  await app.waitText('#pRival', /niveau 10/);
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

test('commencer autre chose n’efface pas la partie en cours', async () => {
  const app = await openApp();
  const { page } = app;
  await app.waitText('#info', /vérifié/);
  await store(app, 'jeu', {
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    side: 'w',
    force: 9,
    ucis: ['e2e4', 'e7e5', 'f1c4', 'b8c6'],
  });
  await app.go('ouverture-gambit-dame');
  await page.click('[data-act=play]'); // une autre partie, depuis une ouverture
  await app.waitText('#pInfo', /Gambit dame/i);
  await page.click('#pResume');
  await app.waitText('#pMoves', /e4[\s\S]*c6/);
  assert.ok(await page.locator('#pResume').isHidden());
  await page.click('#pNew');
  await page.waitForSelector('#sResume:not([hidden])');
  await page.reload();
  await page.click('#sResume');
  await app.waitText('#pMoves', /e4[\s\S]*c6/);
  await app.waitText('#pRival', /niveau 9/);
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

test('une victoire fait monter le niveau, l’annuler le fait redescendre', async () => {
  const app = await openApp();
  const { page } = app;
  await app.waitText('#info', /vérifié/);
  await store(app, 'jeu', {
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    side: 'w',
    force: 9,
    ucis: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'],
  });
  await app.go('jouer');
  await app.tap('#pBoard', 'h5', 'f7');
  await app.waitText('#pNote', /prochaine partie sera au niveau 10/);
  await page.click('#pUndo');
  await page.click('#pNew');
  await app.waitText('#sLevel', /Niveau 9/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('une gaffe contre l’ordinateur est analysée toute seule et devient un exercice', async () => {
  const app = await openApp();
  const { page } = app;
  const { pgn } = makeGame({ id: 'ordi', moves: QUEEN_BLUNDER });
  await page.evaluate(async (text) => {
    const { parseGame } = await import('./src/chess/analysis.js');
    const { saveTrainingGame } = await import('./src/data/collection.js');
    const { player } = await import('./src/data/player.js');
    saveTrainingGame({ ...parseGame(text, player()), id: 'ordi-1' });
  }, pgn);
  await app.go('parties'); // le moteur est libre : la partie passe à l'analyse
  await page.evaluate(async () => {
    const { analyses, on } = await import('./src/state.js');
    if (!analyses.has('ordi-1')) await new Promise((resolve) => on('analysis', resolve));
  });
  await app.go('seance-jour');
  await app.waitText('#practice', /Contre l'ordinateur, tu as joué la flèche rouge/);
  await app.go('profil');
  await app.waitText('#page', /Il me faut des parties/); // le bilan ne compte que les vraies parties
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('une position quittée en cours de jeu se reprend où elle en était', async () => {
  const app = await openApp();
  const { page } = app;
  await app.waitText('#info', /vérifié/);
  const board = 'libre-4k3/8/8/8/8/8/4P3/4K3_w_-_-_0_1';
  await app.go(board);
  await page.click('[data-act=play]');
  await app.tap('#pBoard', 'e2', 'e4');
  await page.clock.runFor(600);
  await app.waitText('#pState', /À toi/);
  const moves = await app.text('#pMoves');
  assert.match(moves, /e4/);
  // Pendant un essai, le « ‹ » du haut ramène à la partie, sans la quitter.
  await page.click('#pTry');
  await app.waitText('#pTools', /Revenir jouer/);
  await page.click('#back');
  await page.waitForSelector('#pTools', { state: 'hidden' });
  assert.equal(await app.text('#pMoves'), moves);
  await page.click('#back');
  await page.click('[data-act=play]');
  await page.waitForSelector('#pBoard [data-s=e4] svg');
  assert.equal(await app.text('#pMoves'), moves);
  assert.deepEqual(app.errors, []);
  await app.close();
});
