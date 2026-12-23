// Échiquiers libres : jouer les deux camps partout, revenir où l'on était, et reprendre ce qui est commencé.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeHistory } from '../games.js';
import { openApp } from './helpers.js';

const history = makeHistory();
const stats = Object.fromEntries(
  history.map((_, i) => [`partie${i}`, [[i % 4 < 2 ? 11 : 12, 'piece_mal_posee']]]),
);
// Mat en deux, puis mat en un : positions inventées.
const PROBLEMS = [
  ['tours', '3k4/8/R7/7R/8/8/8/4K3 b - - 0 1', 'd8e8 h5h7 e8d8 a6a8', 900, 'mateIn2 endgame'],
  ['tours2', '4k3/8/R7/7R/8/8/8/3K4 b - - 0 1', 'e8d8 h5h7 d8e8 a6a8', 900, 'mateIn2 endgame'],
];

test('dans une ouverture, on joue ses coups et ceux de l’adversaire, puis on revient à la variante', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('variante-gambit-dame/0');
  await page.waitForSelector('.demo .bd [data-s=d2]');
  await app.tap('.demo .bd', 'd2', 'd4'); // le coup de la variante
  await app.waitText('.demo .mv', /Pion d5/); // l'adversaire suit la variante
  await page.click('.demo [data-n=prev]');
  await app.waitText('.demo .mv', /Pion d4/);
  await app.tap('.demo .bd', 'a7', 'a5'); // on joue autre chose à sa place
  await app.waitText('#page', /Pion a5/);
  await app.waitText('#page', /Pion a5 (Très bon|Bon|Imprécision|Erreur|Gaffe)/);
  await page.waitForSelector('.demo [data-act=backToLine]:not([disabled])');
  await page.click('.demo [data-act=backToLine]');
  await page.click('.demo [data-n=next]');
  await app.waitText('.demo .mv', /Pion d5/); // la variante est intacte
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('« Adversaire : moi » : l’ordinateur ne joue plus aucun coup de lui-même', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('variante-gambit-dame/0');
  await page.waitForSelector('.demo .bd [data-s=d2]');
  const tool = (act) => page.click(`.demo [data-act=${act}]`);
  const position = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.demo .bd [data-s]')]
        .map((square) => square.dataset.s + (square.querySelector('use')?.getAttribute('href') || ''))
        .join(' '),
    );
  /** Rien ne bouge pendant un temps plus long que la réponse habituelle de l'ordinateur. */
  const isStill = async () => {
    const before = await position();
    await page.waitForTimeout(3000);
    assert.equal(await position(), before, 'un coup a été joué tout seul');
  };

  await tool('auto');
  await app.waitText('.demo .tools', /Meilleur coup[\s\S]*Adversaire : moi/);
  await app.tap('.demo .bd', 'd2', 'd4'); // le coup de la variante : l'adversaire ne la suit pas tout seul
  await app.waitText('.demo .mv', /Pion d4[\s\S]*Joue pour l'adversaire : les Noirs/);
  await isStill();
  await app.tap('.demo .bd', 'a7', 'a6');
  await app.waitText('.demo .mv', /Pion a6 (Très bon|Bon|Impr|Err|Gaf)[\s\S]*À toi de jouer/);
  await isStill();

  await tool('line'); // un seul coup, pour le camp dont c'est le tour
  await app.waitText('.demo .mv', /^\s*2\.[\s\S]*Meilleur coup[\s\S]*Joue pour l'adversaire/);
  await page.waitForSelector('.demo [data-n=next]:disabled'); // ▶ ne fait pas jouer l'ordinateur
  await isStill();

  await page.click('.demo [data-n=play]'); // ⏯ revoit les coups joués, puis s'arrête au dernier
  await app.waitText('.demo .mv', /^[\s\S]*1\. Pion d4/);
  await app.waitText('.demo .mv', /^\s*2\.[\s\S]*Joue pour l'adversaire/);
  await page.waitForSelector('.demo [data-n=play][aria-pressed=false]');

  await tool('auto'); // l'ordinateur reprend les pièces adverses, et seulement elles
  await app.waitText('.demo .mv', /L'ordinateur répond[\s\S]*À toi/);
  await isStill();
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('passer à « moi » pendant que la suite se déroule l’arrête pour de bon', async () => {
  const app = await openApp();
  const { page } = app;
  await app.waitText('#info', /vérifié/);
  await app.go('libre');
  await page.waitForSelector('.demo .bd [data-s=e2]');
  await app.waitText('.demo .tools', /Adversaire : moi/);
  await app.tap('.demo .bd', 'e2', 'e4');
  await app.waitText('.demo .mv', /Pion e4[\s\S]*Aux Noirs de jouer/);
  await page.click('.demo [data-act=auto]'); // les pièces du haut répondent
  await app.waitText('.demo .mv', /^\s*1\.[\s\S]*L'ordinateur répond[\s\S]*À toi/);
  await page.click('.demo [data-act=line]');
  await app.waitText('.demo .mv', /^\s*3\. /);
  await page.click('.demo [data-act=auto]');
  await app.waitText('.demo .mv', /Aux (Blancs|Noirs) de jouer/);
  assert.ok(await page.locator('.demo [data-n=next]').isDisabled(), 'plus aucun coup prévu');
  assert.ok(await page.locator('.demo [data-n=play]').isEnabled(), 'on peut revoir ses coups');
  await page.click('.demo [data-act=auto]');
  await app.waitText('.demo .tools', /Adversaire : l'ordi/);
  await page.reload(); // le réglage est gardé
  await app.waitText('.demo .tools', /Adversaire : l'ordi/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('un coup faible montre en rouge le coup joué, en vert le meilleur', async () => {
  const app = await openApp();
  const { page } = app;
  await app.waitText('#info', /vérifié/);
  // Dame attaquée par un pion : tout coup qui l'oublie est une gaffe.
  await app.go('libre-rnb1kbnr/pppp1ppp/8/4p3/3P3q/2N5/PPP1PPPP/R1BQKBNR_w_KQkq_-_0_1');
  await app.tap('.demo .bd', 'c1', 'g5');
  await app.waitText('#page', /Fou g5 (Très bon|Bon|Imprécision|Erreur|Gaffe)/);
  await app.tap('.demo .bd', 'h4', 'h2'); // le même joueur déplace aussi les noirs
  await app.waitText('#page', /Dame prend h2 Gaffe/);
  await page.waitForSelector('.demo [data-arrow=bad]');
  await page.waitForSelector('.demo [data-arrow=best]');
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('échiquier libre : à deux sans aide, gardé après fermeture, puis contre l’ordinateur', async () => {
  const app = await openApp();
  const { page } = app;
  await app.waitText('#info', /vérifié/);
  await page.click('[data-go=libre]');
  await page.click('[data-act=pair]');
  await app.waitText('#page', /Aux Blancs de jouer/);
  assert.ok(await page.locator('.demo .chances').isHidden(), 'aucune aide à deux');
  await app.tap('.demo .bd', 'e2', 'e4');
  await app.waitText('#page', /Aux Noirs de jouer/);
  await app.tap('.demo .bd', 'e7', 'e5');
  await app.waitText('#page', /Aux Blancs de jouer/);
  await page.reload();
  await app.waitText('#page', /Pion e5[\s\S]*Aux Blancs de jouer/);
  await page.click('[data-act=alone]');
  await page.waitForSelector('.demo .chances:not([hidden])');
  await page.click('.demo [data-act=auto]');
  await page.click('.demo [data-act=line]'); // l'ordinateur joue les meilleurs coups des deux camps
  await app.waitText('.demo [data-act=line]', /Pause/);
  await page.waitForFunction(
    () =>
      document.querySelectorAll('#page [data-line]').length > 3 ||
      /^\s*[4-9]/.test(document.querySelector('.demo .mv')?.innerText || ''),
  );
  await page.click('.demo [data-act=line]');
  await page.click('[data-act=play]');
  await app.waitText('#title', /Exercice/);
  await page.waitForSelector('#pBoard [data-s=e4]');
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('une séance quittée reprend où elle en était, sans refaire les exercices réussis', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('seance-gaffe');
  await app.waitText('#xPanel', /Tu veux jouer/);
  await page.click('[data-act=blunder]');
  await app.waitText('#xPanel', /(Oui !|Non\.)/);
  await page.click('[data-act=next]');
  await app.waitText('#xPanel', /Tu veux jouer/);
  const place = async () => {
    await page.waitForTimeout(2500); // les derniers coups de la partie se rejouent d'abord
    return page.evaluate(() => [
      document.querySelector('#xProgress i').style.width,
      ...[...document.querySelectorAll('#xBoard [data-s]')]
        .filter((square) => square.querySelector('svg'))
        .map((square) => square.dataset.s),
    ]);
  };
  const before = await place();
  await page.reload();
  await app.waitText('#xPanel', /Tu reprends là où tu t.étais arrêté/);
  assert.deepEqual(await place(), before, 'le même exercice');
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('un problème laissé sans réponse revient, un problème réussi non', async () => {
  const app = await openApp({ problems: PROBLEMS });
  const { page } = app;
  await page.click('[data-go=problemes]');
  await page.click('.hero [data-theme]');
  await app.waitText('#qPanel', /À toi de jouer/);
  const kingOn = () =>
    page.evaluate(() => (/roi.e8/.test(document.querySelector('#qPanel').innerText) ? 'e8' : 'd8'));
  const first = await kingOn();
  await page.reload();
  await page.click('.hero [data-theme]');
  await app.waitText('#qPanel', /À toi de jouer/);
  assert.equal(await kingOn(), first, 'le même problème');
  await app.tap('#qBoard', 'h5', 'h7');
  await app.waitText('#qPanel', /Et maintenant/);
  await app.tap('#qBoard', 'a6', 'a8');
  await app.waitText('#qPanel', /Bravo/);
  await page.reload();
  await page.click('.hero [data-theme]');
  await app.waitText('#qPanel', /À toi de jouer/);
  assert.notEqual(await kingOn(), first, 'un autre problème');
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('après un problème, on joue librement sur son échiquier puis on y revient', async () => {
  const app = await openApp({ problems: PROBLEMS });
  const { page } = app;
  await page.click('[data-go=problemes]');
  await page.click('.hero [data-theme]');
  await app.waitText('#qPanel', /À toi de jouer/);
  assert.ok(await page.locator('#qTools').isHidden(), 'pas d’aide avant la réponse');
  await app.tap('#qBoard', 'h5', 'h1');
  await app.waitText('#qPanel', /Pas celui-là/);
  await page.click('[data-act=solution]');
  await page.waitForSelector('#qSteps [data-n=play][aria-pressed=false]');
  await page.click('#qSteps [data-n=first]');
  await page.click('[data-act=free]');
  await page.waitForSelector('#qTools:not([hidden])');
  await page.click('#qTools [data-act=quit]');
  await app.waitText('#qPanel', /La solution/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('contre l’ordinateur, essayer un coup ne change pas la partie', async () => {
  const app = await openApp();
  const { page } = app;
  await page.click('[data-tab=jouer]');
  await page.click('#sGo');
  await app.tap('#pBoard', 'e2', 'e4');
  await page.clock.runFor(600);
  await app.waitText('#pState', /À toi/);
  const moves = await app.text('#pMoves');
  await page.click('#pTry');
  await page.waitForSelector('#pTools:not([hidden])');
  await app.tap('#pBoard', 'd2', 'd4');
  await app.waitText('#pFree', /Pion d4 (Très bon|Bon|Imprécision|Erreur|Gaffe)/);
  await page.click('#pTools [data-act=quit]');
  assert.equal(await app.text('#pMoves'), moves);
  await app.waitText('#pState', /À toi/);
  assert.deepEqual(app.errors, []);
  await app.close();
});
