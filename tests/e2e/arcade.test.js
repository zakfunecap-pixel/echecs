// Mini-jeux, personnages, parcours et problème du jour : chacun jusqu'au bout, record et retour compris.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { hangingPieces } from '../../src/games/hanging.js';
import { LEGENDS } from '../../src/games/legendGames.js';
import { buildStage } from '../../src/games/stars.js';
import { Chess } from '../../vendor/chess.js';
import { makeHistory } from '../games.js';
import { openApp } from './helpers.js';

const nameOf = (square) => 'abcdefgh'[square % 8] + (8 - (square >> 3));

async function openGame(app, id) {
  await app.page.click('[data-tab=problemes]');
  await app.page.click('#problems [data-go=jeux]');
  await app.page.click(`[data-go=jeu-${id}]`);
  await app.page.click('[data-act=begin]');
}

/** Pièces affichées : { case: 'wq' }. */
const shown = (page, board) =>
  page.$$eval(`${board} [data-s]`, (squares) =>
    Object.fromEntries(
      squares
        .map((square) => [square.dataset.s, square.querySelector('svg use')?.getAttribute('href')?.slice(1)])
        .filter(([, piece]) => piece),
    ),
  );

function fenOf(pieces) {
  const rows = [8, 7, 6, 5, 4, 3, 2, 1].map((rank) =>
    [...'abcdefgh']
      .map((file) => {
        const piece = pieces[file + rank];
        if (!piece) return '1';
        return piece[0] === 'w' ? piece[1].toUpperCase() : piece[1];
      })
      .join('')
      .replace(/1+/g, (empty) => empty.length),
  );
  return `${rows.join('/')} w - - 0 1`;
}

test('les cases : toucher la case demandée, puis le record est gardé', async () => {
  const app = await openApp();
  const { page } = app;
  await openGame(app, 'cases');
  for (let i = 1; i <= 3; i++) {
    await app.tap('#aBoard', await app.text('.wanted'));
    await app.waitText('#aBar', new RegExp(`^\\s*${i}\\s`));
  }
  await page.clock.runFor(31_000);
  await app.waitText('#aPanel', /Nouveau record !\s*3/);
  await page.click('[data-act=menu]');
  await app.waitText('#page', /Les cases[\s\S]*Record : 3/);
  await app.go('');
  await app.waitText('#page', /Un jeu ou une partie[\s\S]*Fait/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('pièces en prise : chaque pièce trouvée compte, une pièce à l’abri coûte du temps', async () => {
  const app = await openApp({ months: { '2026/12': makeHistory() } });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await openGame(app, 'prise');
  await app.waitText('#aPanel', /pièces? à prendre/);
  const pieces = await shown(page, '#aBoard');
  const targets = hangingPieces(fenOf(pieces)).map(({ square }) => square);
  assert.ok(targets.length);
  const king = Object.keys(pieces).find((square) => pieces[square] === 'wk');
  await app.tap('#aBoard', king);
  await app.waitText('#aPanel', /Non/);
  await app.tap('#aBoard', targets[0]);
  await app.waitText('#aBar', /^\s*1\s/);
  await page.clock.runFor(61_000);
  await app.waitText('#aPanel', /Nouveau record !/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('chasse aux étoiles : une étape finie ouvre la suivante, même après être sorti', async () => {
  const app = await openApp();
  const { page } = app;
  await openGame(app, 'etoiles');
  const { path } = buildStage(1);
  for (const square of path.slice(1)) await app.tap('#aBoard', nameOf(square));
  await app.waitText('#aPanel', /Parfait !/);
  await page.click('[data-act=next]');
  await app.waitText('#aBar', /Étape 2/);
  await page.click('[data-act=show]');
  await page.waitForSelector('#aBoard [data-arrow=plan]');
  await page.click('[data-act=clear]');
  await page.click('#back');
  await app.go('jeux');
  await app.waitText('#page', /Chasse aux étoiles[\s\S]*Étape 2/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('mémoire : les pièces disparaissent, et trois erreurs finissent la partie', async () => {
  const app = await openApp({ problems: null });
  const { page } = app;
  await openGame(app, 'memoire');
  await page.waitForSelector('[data-act=ready]');
  const pieces = await shown(page, '#aBoard');
  assert.equal(Object.keys(pieces).length, 3);
  await page.click('[data-act=ready]');
  assert.deepEqual(await shown(page, '#aBoard'), {});
  for (let i = 0; i < 3; i++) {
    const asked = (await page.getAttribute('.asked use', 'href')).slice(1);
    await app.tap(
      '#aBoard',
      Object.keys(pieces).find((square) => pieces[square] === asked),
    );
    delete pieces[Object.keys(pieces).find((square) => pieces[square] === asked)];
  }
  await app.waitText('#aPanel', /Tout juste !/);
  await page.clock.runFor(1500);
  await app.waitText('#aBar', /4 pièces/);
  const next = await shown(page, '#aBoard');
  await page.click('[data-act=ready]');
  const empty = ['a1', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1', 'h1', 'a5', 'b5'].filter((name) => !next[name]);
  await app.tap('#aBoard', ...empty.slice(0, 3));
  await app.waitText('#aPanel', /Elle était là/);
  await page.clock.runFor(2500);
  await app.waitText('#aPanel', /Nouveau record !\s*1/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('qui est mieux : dix positions jugées, avec les vraies chances', async () => {
  const app = await openApp({ problems: null });
  const { page } = app;
  await openGame(app, 'avis');
  for (let round = 1; round <= 10; round++) {
    await app.waitText('#aBar', new RegExp(`^\\s*${round} / 10`));
    await page.click('[data-act=even]');
    await app.waitText('#aPanel', /Chances : Blancs \d+ %, Noirs \d+ %/);
    await page.click('[data-act=next]');
  }
  await app.waitText('#aPanel', /\d+ sur 10/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('partie de légende : retrouver les coups du champion, puis la revoir', async () => {
  const app = await openApp();
  const { page } = app;
  await app.go('jeu-legende');
  await page.click('[data-go=jeu-legende-legal]');
  await page.click('[data-act=skip]');
  const { moves, from } = LEGENDS.find(({ id }) => id === 'legal');
  const chess = new Chess();
  for (const san of moves.split(' ')) {
    const isAsked = chess.turn() === 'w' && Number(chess.fen().split(' ')[5]) >= from;
    const move = chess.move(san);
    if (!isAsked) continue;
    await app.waitText('#aPanel', /Trouve le coup/);
    await app.tap('#aBoard', move.from, move.to);
    await app.waitText('#aPanel', /C’est ça !/);
    await page.clock.runFor(5000);
  }
  await app.waitText('#aPanel', /3 coups de champion sur 3/);
  await page.click('[data-act=watch]');
  await app.waitText('#title', /Le piège de Légal/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('un personnage et une guerre des pions : l’adversaire a un nom, le premier pion au bout gagne', async () => {
  const app = await openApp();
  const { page } = app;
  await page.click('[data-tab=jouer]');
  await page.click('[data-rival=ilyas]');
  await page.click('[data-rule=pions]');
  await page.click('#sGo');
  await app.waitText('#pRival', /Petit Ilyas/);
  assert.equal(Object.keys(await shown(page, '#pBoard')).length, 18);
  await page.evaluate(async () => {
    const { storage } = await import('./src/data/storage.js');
    const saved = await storage.get('jeu');
    await storage.set('jeu', { ...saved, fen: '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', moves: [], pgn: '' });
  });
  await page.reload();
  await page.waitForSelector('#pBoard [data-s=a7] svg');
  await app.tap('#pBoard', 'a7', 'a8');
  await page.click('.promo button, [data-promotion]');
  await app.waitText('#pState', /Gagné/);
  await page.waitForSelector('#pRematch:not([hidden])');
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('parcours : six problèmes, des étoiles, et l’étape suivante s’ouvre', async () => {
  // Six fois la même position inventée, sous six noms : deux coups pour mater.
  const problems = Array.from({ length: 6 }, (_, i) => [
    `tours-${i}`,
    '3k4/8/R7/7R/8/8/8/4K3 b - - 0 1',
    'd8e8 h5h7 e8d8 a6a8',
    600,
    'mateIn2',
  ]);
  const app = await openApp({ problems });
  const { page } = app;
  await app.go('problemes-etape-1');
  for (let i = 0; i < 6; i++) {
    await app.waitText('#qPanel', /À toi de jouer/);
    await app.tap('#qBoard', 'h5', 'h7');
    await app.waitText('#qPanel', /Et maintenant/);
    await app.tap('#qBoard', 'a6', 'a8');
    await app.waitText('#qPanel', /Bravo/);
    await page.click('[data-act=next]');
  }
  await app.waitText('#qPanel', /Sans faute : trois étoiles !/);
  await page.click('[data-act=path]');
  await page.waitForSelector('.stage.done .stars .on');
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('problème du jour : le même toute la journée, compté une seule fois', async () => {
  const app = await openApp({ problems: null });
  const { page } = app;
  const index = JSON.parse(readFileSync(new URL('../../data/problemes/index.json', import.meta.url), 'utf8'));
  assert.ok(index[900]);
  await page.click('[data-tab=problemes]');
  await page.click('#problems [data-go=problemes-jour]');
  await app.waitText('#qPanel', /À toi de jouer/);
  const first = await shown(page, '#qBoard');
  await page.click('[data-act=solution]');
  await page.waitForSelector('#qSteps [data-n=play][aria-pressed=false]');
  await page.click('#back');
  await app.waitText('#qPanel', /Problème du jour[\s\S]*Raté, la solution t’attend/);
  await page.click('#problems [data-go=problemes-jour]');
  await app.waitText('#qPanel', /À toi de jouer/);
  assert.deepEqual(await shown(page, '#qBoard'), first);
  assert.deepEqual(app.errors, []);
  await app.close();
});
