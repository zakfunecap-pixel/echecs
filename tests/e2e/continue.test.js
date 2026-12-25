// Après un exercice : il est annoncé fini, puis la partie continue sans changer le résultat.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeHistory } from '../games.js';
import { openApp } from './helpers.js';

const history = makeHistory();
const stats = Object.fromEntries(
  history.map((_, i) => [`partie${i}`, [[i % 4 < 2 ? 11 : 12, 'piece_mal_posee']]]),
);
const PROBLEMS = [
  // L'adversaire laisse un pion ; après la prise, la partie n'est pas finie.
  [
    'pion',
    'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
    'c6d4 f3e5',
    900,
    'hangingPiece',
  ],
];

test('séance du jour : la partie continue après la réponse, et l’exercice suivant reste à un appui', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('seance-jour');
  await app.waitText('#xPanel', /À toi de jouer/);
  assert.doesNotMatch(await app.text('#xPanel'), /Exercice terminé/);
  assert.equal(await page.locator('[data-act=go]').count(), 0, 'pas avant la réponse');
  await page.click('[data-act=solution]');
  await app.waitText('#xPanel', /Exercice terminé[\s\S]*La solution/);
  await app.waitText('#xButtons', /À quoi sert ce coup \?[\s\S]*Voir la suite[\s\S]*Continuer la partie/);

  // Depuis l'explication aussi, on peut continuer.
  await page.click('[data-act=why]');
  await page.click('#xButtons [data-act=go]');
  // Le coup conseillé est joué, l'adversaire répond, puis c'est à l'utilisateur.
  await app.waitText('#xPanel', /Exercice terminé[\s\S]*L'ordinateur répond[\s\S]*À toi/);
  await page.click('#xTools [data-act=bestMove]');
  await page.click('#xTools [data-act=quit]');
  await app.waitText('#xPanel', /Exercice terminé[\s\S]*La solution/);

  await page.click('[data-act=go]');
  await page.click('#xTools [data-act=next]');
  await app.waitText('#xJumps', /2 \/ /);
  assert.ok(await page.locator('#xTools').isHidden());
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('un problème trouvé se continue, sans toucher au score', async () => {
  const app = await openApp({ problems: PROBLEMS });
  const { page } = app;
  await app.go('problemes-suite');
  await app.waitText('#qPanel', /À toi de jouer/);
  await app.tap('#qBoard', 'f3', 'e5');
  await app.waitText('#qPanel', /Problème terminé[\s\S]*Bravo/);
  const score = await app.text('#qBar');
  await page.click('[data-act=go]');
  await app.waitText('#qPanel', /Problème terminé[\s\S]*L'ordinateur répond[\s\S]*À toi/);
  await page.click('#qTools [data-act=bestMove]');
  await app.waitText('#qPanel', /[5-9]\. /);
  assert.equal(await app.text('#qBar'), score);
  await page.click('#qTools [data-act=next]');
  await app.waitText('#qPanel', /Tu as fait tous les problèmes/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('série éclair : une position ratée se continue, puis on retrouve ses résultats', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('eclair-survie'); // une seule erreur, et c'est fini
  await page.click('[data-act=start]');
  await page.waitForSelector('#rBoard [data-s]');
  // Joue le premier coup permis de chaque position, jusqu'à la première erreur.
  const missed = page.locator('[data-missed]');
  while (!(await missed.count())) {
    for (const from of await page.locator('#rBoard .grab').all()) {
      await from.click();
      const target = page.locator('#rBoard :is(.dot, .cap)').first();
      if (!(await target.count())) continue;
      await target.click();
      if (await page.locator('#rBoard .promo').count()) await page.click('#rBoard [data-p=q]');
      break;
    }
    await page.waitForTimeout(1600); // le temps de voir la solution
  }
  await page.click('[data-missed="0"]');
  await app.waitText('#rPanel', /À toi|Échec et mat|Meilleur coup/);
  await page.click('#rTools [data-act=quit]');
  await app.waitText('#rPanel', /À revoir[\s\S]*(Continuer la partie|Voir sur l'échiquier)/);
  assert.ok(await page.locator('#rBoard').isHidden());
  assert.deepEqual(app.errors, []);
  await app.close();
});
