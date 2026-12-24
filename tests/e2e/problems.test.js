// Problèmes : suite complète, score, indice, solution, problèmes ratés à refaire.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openApp } from './helpers.js';

// Positions inventées. L'adversaire joue d'abord, puis il faut trouver deux coups.
const PROBLEMS = [
  // Deux tours contre un roi : le roi va en e8, puis Th7 et Ta8 mat.
  ['tours', '3k4/8/R7/7R/8/8/8/4K3 b - - 0 1', 'd8e8 h5h7 e8d8 a6a8', 900, 'mateIn2 endgame'],
];

test('trouve toute la suite, gagne des points, puis tout est vu', async () => {
  const app = await openApp({ problems: PROBLEMS });
  const { page } = app;
  await app.waitText('#page', /Problèmes/);
  await page.click('[data-go=problemes]');
  await app.waitText('#qPanel', /900/);
  await page.click('.hero [data-go=problemes-suite]');
  await app.waitText('#qPanel', /À toi de jouer[\s\S]*roi.e8/);
  // ◀ remontre le coup de l'adversaire sans rien compter.
  await page.click('#qSteps [data-n=prev]');
  await page.waitForSelector('#qBoard [data-s=d8] use, #qBoard [data-s=d8] svg');
  await app.waitText('#qBar', /^\s*900/);
  await page.click('#qSteps [data-n=next]');
  await app.tap('#qBoard', 'h5', 'h7');
  await app.waitText('#qPanel', /Et maintenant/);
  await app.tap('#qBoard', 'a6', 'a8');
  await app.waitText('#qPanel', /Bravo[\s\S]*Mat en 2/);
  await app.waitText('#qBar', /930 \+30[\s\S]*Série.: 1/);
  await page.click('#qSteps [data-n=prev]');
  await page.click('#qSteps [data-n=next]');
  await page.click('[data-act=why]');
  await app.waitText('#qPanel', /Le bon coup/);
  await page.click('#qSteps [data-n=next]');
  await app.waitText('#qPanel', /Il répond/);
  await page.click('[data-act=next]');
  await app.waitText('#qPanel', /Tu as fait tous les problèmes/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('un problème raté coûte des points et revient dans « à refaire »', async () => {
  const app = await openApp({ problems: PROBLEMS });
  const { page } = app;
  await page.click('[data-go=problemes]');
  await page.click('details:has([data-theme=mateIn2]) summary');
  await page.click('[data-theme=mateIn2]');
  await app.waitText('#qPanel', /À toi de jouer/);
  await app.tap('#qBoard', 'h5', 'h1');
  await app.waitText('#qPanel', /Pas celui-là/);
  await app.waitText('#qBar', /870 −30/);
  await page.click('[data-act=whyNot]');
  await app.waitText('#qPanel', /Ton coup[\s\S]*[Tt]our h1/);
  await page.click('[data-act=whyClose]');
  await page.click('[data-act=solution]');
  await page.waitForSelector('#qBoard [data-arrow=best]');
  await app.waitText('#qPanel', /La solution[\s\S]*Mat en 2/);
  await page.waitForSelector('#qSteps [data-n=next][disabled]'); // la solution s'est déroulée seule
  await page.waitForSelector('#qSteps [data-n=play][aria-pressed=false]');
  await page.click('#back');
  await page.click('[data-go=problemes]');
  await page.click('[data-replay]');
  await app.waitText('#qPanel', /À toi de jouer/);
  await page.click('[data-act=hint]');
  await app.waitText('#qPanel', /surlignée/);
  await app.tap('#qBoard', 'h5', 'h7');
  await app.waitText('#qPanel', /Et maintenant/);
  await app.tap('#qBoard', 'a6', 'a8');
  await app.waitText('#qPanel', /Trouvé/);
  await app.waitText('#qBar', /À refaire/);
  assert.deepEqual(app.errors, []);
  await app.close();
});
