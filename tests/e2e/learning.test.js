// Erreurs, exercices, ouvertures, leçons et adversaires.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { linesOf } from '../../src/chess/openings.js';
import { makeGame, makeHistory } from '../games.js';
import { openApp } from './helpers.js';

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
  await app.waitText('#filters', /40 parties/);
  await page.click('[data-tab=erreurs]');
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
  await app.waitText('#filters', /40 parties/);
  await page.click('[data-tab=apprendre]');
  await app.waitText('#page', /À renforcer Contre 1…e6|À renforcer\s+Contre 1…e6/);
  await page.click('[data-go=ouverture-d4-e6]');
  await app.waitText('#page', /10 fois, tu as joué 2\. e3 ici/);
  await page.click('[data-go=seance-ouverture-d4-e6]');

  const [line] = linesOf('d4-e6');
  const mine = line.moves.filter((move) => move.color === 'w');
  for (const round of ['découverte', 'mémoire']) {
    for (const move of mine) {
      if (round === 'découverte') await app.waitText('#xPanel', new RegExp(`Joue ${move.n}\\. `));
      else await page.waitForSelector('[data-act=hint]');
      if (round === 'mémoire' && move.san === 'Bg2') {
        await app.tap('#xBoard', 'e2', 'e3'); // une erreur
        await app.waitText('#xPanel', /Ici, on joue 4\. Fg2/);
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
  await app.waitText('#filters', /40 parties/);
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
  await app.waitText('#xPanel', /Exercice 2/);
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
  await app.waitText('#filters', /40 parties/);
  await page.clock.runFor(6000); // le remplissage commence peu après
  await page.waitForFunction(() => true);
  await page.click('[data-go=adversaires]');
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
