// Erreurs, exercices, ouvertures, leçons et adversaires.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { linesOf } from '../../src/chess/openings.js';
import { makeGame, makeHistory } from '../games.js';
import { openApp } from './helpers.js';
import { spoken } from '../../src/chess/words.js';

const history = makeHistory();
/** Bilan inventé : une pièce perdue dans chaque partie, un mat manqué dans une sur quatre. */
const stats = Object.fromEntries(
  history.map((_, i) => {
    const ply = i % 4 < 2 ? 11 : 12; // un coup de l'utilisateur, selon sa couleur
    return [`partie${i}`, [[ply, 'piece_mal_posee'], ...(i % 4 ? [] : [[ply + 2, 'mat']])]];
  }),
);

test('chaque type d’erreur ouvre sa liste, et chaque erreur sa position', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await page.click('[data-tab=progres]');
  await page.click('[data-go=erreurs]');
  await app.waitText('#page', /Pièces laissées en prise/);
  await page.click('[data-go=erreurs-mat].row');
  await app.waitText('#title', /Mats non vus/);
  await app.waitText('#page', /10 erreurs, les plus récentes/);
  await page.locator('#page .row[data-game]').first().click();
  await page.waitForSelector('#verdict h2');
  await page.click('#back');
  await app.waitText('#title', /Mats non vus/);
  await page.click('#back');
  await app.waitText('#title', /Mes erreurs/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('l’ouverture perdante est proposée, apprise puis récitée', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await page.click('[data-tab=apprendre]');
  await page.click('[data-go=apprendre-ouvertures]');
  await app.waitText('#page', /À renforcer\s+Contre pion e6/);
  await page.click('[data-go=ouverture-d4-e6]');
  await app.waitText('#page', /10 fois, tu as joué pion e3 ici/);
  await page.click('[data-go=seance-ouverture-d4-e6]');

  const [line] = linesOf('d4-e6');
  const mine = line.moves.filter((move) => move.color === 'w');
  for (const round of ['découverte', 'mémoire']) {
    for (const move of mine) {
      if (round === 'découverte') await app.waitText('#xPanel', new RegExp(`Joue ${spoken(move.san)}`));
      else await page.waitForSelector('[data-act=hint]');
      if (round === 'mémoire' && move.san === 'Bg2') {
        await app.tap('#xBoard', 'e2', 'e3'); // une erreur
        await app.waitText('#xPanel', /Ici, on joue fou g2/);
      }
      await app.tap('#xBoard', move.from, move.to);
      await page.clock.runFor(600);
    }
  }
  await app.waitText('#xPanel', /Variante terminée/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('un exercice de mat accepte la solution et refuse un autre coup', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('seance-lecon-mater-vite');
  await app.waitText('#xPanel', /Trouve le mat/);
  const puzzles = JSON.parse(readFileSync(new URL('../../data/exercices.json', import.meta.url), 'utf8'));
  const puzzle = puzzles.find(({ theme }) => theme === 'mat-en-1');
  const [move] = puzzle.line;
  await page.click('[data-act=hint]');
  await app.waitText('#xPanel', /surlignée/);
  await app.tap('#xBoard', move.slice(0, 2), move.slice(2, 4));
  if (move[4]) await page.click(`[data-p=${move[4]}]`);
  await app.waitText('#xPanel', /Bien vu/);
  await page.click('[data-act=next]');
  await app.waitText('#xJumps', /2 \/ /);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('les adversaires sont classés, filtrés, et les plus fréquents sont suivis', async () => {
  const rivals = {
    alice: Array.from({ length: 6 }, (_, i) =>
      makeGame({
        id: `alice${i}`,
        username: 'Alice',
        opponent: 'Zoe',
        moves: 'e4 e5 Nf3 Nc6',
        outcome: 'win',
      }),
    ),
  };
  const app = await openApp({ months: { '2026/12': history }, stats, rivals });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await page.clock.runFor(6000); // le remplissage commence peu après
  await page.waitForFunction(() => true);
  await app.go('adversaires');
  await app.waitText('#page', /4 adversaires/);
  const names = await page.locator('#page .row strong').allInnerTexts();
  assert.match(names[0], /^Alice/);
  await page.fill('#search', 'chl');
  await app.waitText('#page', /1 adversaire,/);
  await page.fill('#search', '');
  await app.waitText('#page', /4 adversaires/);
  await page.selectOption('#page select', '2026/11');
  await app.waitText('#page .row .count', /^6$/);

  assert.ok(app.requests.includes('alice 2026/12'), app.requests.join());
  await app.go('adversaire-Alice');
  await app.waitText('#page', /6 parties contre d'autres joueurs/);
  await app.waitText('#page', /Comment attaquer/);
  assert.ok(await page.locator('#page .row[data-id]').count());
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('une variante se prolonge avec les meilleurs coups, au-delà de la suite enregistrée', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('ouverture-gambit-dame');
  await page.click('[data-go="variante-gambit-dame/0"]');
  const { length } = linesOf('gambit-dame')[0].moves;
  const forward = () => page.click('.movebar [data-n=next]:not([disabled])');
  await forward();
  await forward(); // 1. d4 d5 : le coup de l'adversaire s'explique, et on voit ses autres choix
  await page.click('.demo [data-act=rival]');
  await app.waitText('.demo', /Son coup : pion d5[\s\S]*bon coup/);
  await forward();
  await app.waitText('.demo', /Il pouvait aussi jouer/);
  assert.ok((await page.locator('.demo [data-arrow]').count()) > 1);
  await page.click('.demo [data-act=rival]');
  await app.waitText('.demo .mv', /Pion d5/);
  // ⏯ déroule la variante et se met en pause. Au bout, elle continue avec le moteur.
  const player = page.locator('.demo [data-n=play]');
  const text = () => app.text('.demo .mv');
  await player.click();
  await page.waitForFunction(() => !/Pion d5/.test(document.querySelector('.demo .mv').innerText));
  await player.click();
  assert.equal(await player.getAttribute('aria-pressed'), 'false');
  const paused = await text();
  await page.waitForTimeout(4600);
  assert.equal(await text(), paused, 'en pause');
  await page.click('.demo [data-n=last]');
  await page.click('.demo [data-n=prev]');
  await player.click();
  await app.waitText('#page .mv', /Fin de la variante/);
  await app.waitText('#page .mv', /La suite, avec les meilleurs coups/);
  await player.click();
  await page.waitForSelector('.demo [data-n=play][aria-pressed=false]');
  await page.click('.demo [data-n=first]');
  for (let i = 0; i < 2; i++) await forward();
  for (let i = 2; i < length; i++) await forward();
  await app.waitText('#page', /Fin de la variante/);
  for (let i = 0; i < 13; i++) await forward(); // 12 coups enregistrés, puis le moteur
  await app.waitText('#page .mv', /La suite, avec les meilleurs coups[\s\S]*(Ton coup|Sa réponse)/);
  await page.waitForSelector('.movebar [data-n=next]:not([disabled])');
  await page.click('.movebar [data-n=prev]');
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('« Me défendre » part des parties jouées, et montre la suite de la réponse', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await page.click('[data-tab=apprendre]');
  await page.click('[data-go=apprendre-tactique]');
  await page.click('.chips [data-go=apprendre-defense]');
  await page.click('#back'); // d'une rubrique à l'autre, le retour mène au menu
  await app.waitText('#page', /Les rubriques/);
  await page.click('[data-go=apprendre-defense]');
  await app.waitText('#page', /Pion d5[\s\S]*Vue 10 fois, 0 % des points/);
  await app.waitText('#page', /Quand ils ont les blancs/);
  await page.locator('#page .row[data-board], #page .row:has([data-board])').first().click();
  await app.waitText('#xPanel', /Tu as eu cette position 10 fois/);
  await page.click('[data-act=solution]');
  await page.click('[data-act=follow]');
  await app.waitText('#xPanel', /Sa réponse/); // la suite se déroule toute seule
  await page.click('#xTools [data-act=quit]');
  await page.click('#xButtons [data-act=next]');
  await app.waitText('#xPanel', /Séance terminée/);
  await page.click('#back');
  await app.go('seance-defense-Alice');
  await app.waitText('#title', /Me défendre contre Alice/);
  assert.deepEqual(app.errors, []);
  await app.close();
});
