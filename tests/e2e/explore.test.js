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
  await page.click('.demo [data-act=home]:not([disabled])');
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

  await tool('w-me');
  await tool('b-me');
  await page.waitForSelector('.demo [data-act=b-me][aria-pressed=true]');
  await app.tap('.demo .bd', 'd2', 'd4'); // le coup de la variante : l'adversaire ne la suit pas tout seul
  await app.waitText('.demo .mv', /Pion d4[\s\S]*Joue pour l'adversaire : les Noirs/);
  await isStill();
  await app.tap('.demo .bd', 'a7', 'a6');
  await app.waitText('.demo .mv', /Pion a6 (Très bon|Bon|Impr|Err|Gaf)[\s\S]*À toi de jouer/);
  await isStill();

  await tool('bestMove'); // un seul coup, pour le camp dont c'est le tour
  await app.waitText('.demo .mv', /^\s*2\.[\s\S]*Meilleur coup[\s\S]*Joue pour l'adversaire/);
  await isStill();

  await tool('b-computer'); // l'ordinateur prend les pièces adverses, et seulement elles
  await app.waitText('.demo .mv', /L'ordinateur répond[\s\S]*À toi/);
  await isStill();
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('pause, un coup, puis « L’ordi » pour les deux : la suite repart de la position affichée', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('variante-gambit-dame/0');
  const play = '.demo [data-n=play]';
  const number = async () => +/(\d+)\. /.exec(await app.text('.demo .mv'))?.[1];
  await page.click(play);
  await app.waitText('.demo .mv', /^\s*2\. /);
  await page.click(play);
  await page.waitForSelector(`${play}[aria-pressed=false]`);
  if (/^\s*2\. Pion c4/.test(await app.text('.demo .mv'))) await page.click('.demo [data-n=next]');
  const paused = await number();
  await app.tap('.demo .bd', 'a2', 'a3'); // hors de la variante
  await app.waitText('.demo .mv', /Pion a3/);
  const seen = [];
  await page.click('.demo [data-act=w-computer]'); // son coup avait repris les Blancs
  for (let count = 0; count < 30; count++) {
    seen.push(await number());
    await page.waitForTimeout(100);
  }
  assert.ok(Math.min(...seen) > paused, `coups vus : ${seen}`);
  assert.ok(Math.max(...seen) > paused + 1, 'la suite avance');

  // « Moi » reprend la main sur la position affichée.
  await page.waitForSelector(`${play}[aria-pressed=true]`);
  await page.click('.demo [data-act=b-me]');
  await page.click('.demo [data-act=w-me]');
  await page.waitForSelector(`${play}[aria-pressed=false]`);
  assert.ok((await number()) > paused);

  // « La variante » ramène là où elle a été quittée, et ▶ la continue.
  await page.click('.demo [data-act=home]');
  assert.equal(await number(), paused);
  // Une fois sur la variante, le même bouton ramène au début.
  await app.waitText('.demo [data-act=home]', /Au début/);
  await page.click('.demo [data-n=next]');
  await app.waitText('.demo .mv', new RegExp(`${paused + 1}\\. (?!Pion a3)`));
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('« Moi », un coup, puis « L’ordi » : il répond à ce coup, sans revenir à la position de départ', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('variante-gambit-dame/0');
  await page.click('.demo [data-n=play]');
  await app.waitText('.demo .mv', /^\s*1\. Pion d5/);
  await page.click('.demo [data-n=play]');
  await page.click('.demo [data-act=w-me]');
  await page.click('.demo [data-act=b-me]');
  await app.tap('.demo .bd', 'a2', 'a3');
  await app.waitText('.demo .mv', /2\. Pion a3 (Très bon|Bon|Impr|Err|Gaf)/);
  await page.click('.demo [data-act=b-computer]');
  await app.waitText('.demo .mv', /2\. Pion a3[\s\S]*L'ordinateur répond[\s\S]*À toi/);
  await page.waitForTimeout(1500);
  await app.waitText('.demo .mv', /2\. Pion a3[\s\S]*L'ordinateur répond[\s\S]*À toi/);
  await page.click('.demo [data-n=play]'); // ⏯ ne joue pas à sa place
  await app.waitText('.demo .mv', /À toi : les Blancs sont sur « Moi »/);
  await page.click('.demo [data-act=w-computer]'); // les deux à l'ordinateur : il continue tout seul
  await app.waitText('.demo .mv', /[45]\. /);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('pendant que l’ordinateur joue, toucher une de ses pièces rend la main, et le coup est jugé', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('variante-gambit-dame/0');
  const play = '.demo [data-n=play]';
  const tapPiece = async (after) => {
    await page.click(play);
    await app.waitText('.demo .mv', after);
    await page.click('.demo .bd [data-s=a2]'); // un seul appui : arrête la suite et choisit le pion
    await page.waitForSelector('.demo .bd [data-s=a3].dot');
    await page.waitForSelector(`${play}[aria-pressed=false]`);
    await page.click('.demo .bd [data-s=a3]');
    await app.waitText('.demo .mv', /2\. Pion a3 (Très bon|Bon|Impr|Err|Gaf)/);
    await app.waitText('.demo .mv', /L'ordinateur répond[\s\S]*À toi/); // sans rien d'autre à toucher
    await app.waitText('.demo .tries', /Toi\s*2\. Pion a3\s*\d+ %/);
  };
  await tapPiece(/1\. Pion d5/); // c'était à lui de jouer
  await page.click('.demo [data-act=home]');
  await page.click('.demo [data-n=first]');
  await page.click('.demo [data-act=w-computer]'); // relance la démonstration
  await page.click(play);
  await page.click('.demo [data-n=first]');
  await tapPiece(/1\. Pion d4/); // c'était à l'adversaire : il joue d'abord
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('partie contre l’ordinateur : ⏯ continue depuis la position, sans remonter ni changer la partie', async () => {
  const app = await openApp();
  const { page } = app;
  await page.click('[data-tab=jouer]');
  await page.click('#sGo');
  await app.tap('#pBoard', 'e2', 'e4');
  await page.clock.runFor(600);
  await app.waitText('#pState', /À toi/);
  const moves = await app.text('#pMoves');
  await page.click('#pSteps [data-n=play]');
  await app.waitText('#pFree', /^\s*2\. /);
  await page.click('#pTools [data-act=quit]');
  assert.equal(await app.text('#pMoves'), moves);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('le choix « Moi » ou « L’ordi » est gardé sur l’échiquier libre', async () => {
  const app = await openApp();
  const { page } = app;
  await app.waitText('#info', /vérifié/);
  await app.go('libre');
  await page.waitForSelector('.demo [data-act=b-me][aria-pressed=true]');
  await app.tap('.demo .bd', 'e2', 'e4');
  await app.waitText('.demo .mv', /Pion e4[\s\S]*Aux Noirs de jouer/);
  await page.click('.demo [data-act=b-computer]'); // les pièces du haut répondent
  await app.waitText('.demo .mv', /^\s*1\.[\s\S]*L'ordinateur répond[\s\S]*À toi/);
  await page.reload();
  await page.waitForSelector('.demo [data-act=b-computer][aria-pressed=true]');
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
  await page.click('.demo [data-act=b-computer]');
  await page.click('.demo [data-act=w-computer]'); // l'ordinateur joue les meilleurs coups des deux camps
  await page.waitForSelector('.demo [data-n=play][aria-pressed=true]');
  await page.waitForFunction(
    () =>
      document.querySelectorAll('#page [data-line]').length > 3 ||
      /^\s*[4-9]/.test(document.querySelector('.demo .mv')?.innerText || ''),
  );
  await page.click('.demo [data-n=play]');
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

test('⏯ ne joue jamais une couleur réglée sur « Moi »', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('variante-gambit-dame/0');
  const play = '.demo [data-n=play]';
  const title = () => app.text('.demo .mv strong');
  const isStill = async () => {
    const before = await title();
    await page.waitForTimeout(3000);
    assert.equal(await title(), before, 'un coup a été joué tout seul');
  };
  await page.click('.demo [data-act=w-me]');
  await page.click(play);
  await app.waitText('.demo .mv', /À toi : les Blancs sont sur « Moi »/);
  await app.tap('.demo .bd', 'd2', 'd4');
  await app.waitText('.demo .mv', /Pion d5/); // l'ordinateur joue sa couleur, puis attend
  await page.click(play);
  await app.waitText('.demo .mv', /À toi : les Blancs sont sur « Moi »/);
  await isStill();
  await page.click('.demo [data-act=b-me]'); // aucune couleur pour lui : il ne joue rien
  await app.tap('.demo .bd', 'a2', 'a3');
  await app.waitText('.demo .mv', /Pion a3 (Très bon|Bon|Impr|Err|Gaf)/);
  await page.click(play);
  await app.waitText('.demo .mv', /À toi : les Noirs sont sur « Moi »/);
  await isStill();
  await page.click('.demo [data-act=bestMove]'); // un seul coup, à la demande
  await app.waitText('.demo .mv', /Meilleur coup/);
  await isStill();
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('« Moi » ou « L’ordi » pour chaque couleur : les quatre réglages, avec lecture et pause', async () => {
  const app = await openApp();
  const { page } = app;
  await app.waitText('#info', /vérifié/);
  await app.go('libre');
  const play = '.demo [data-n=play]';
  const pick = (act) => page.click(`.demo [data-act=${act}]`);
  const isOn = (act) => page.waitForSelector(`.demo [data-act=${act}][aria-pressed=true]`);
  await isOn('w-me'); // les deux à l'utilisateur au départ
  await isOn('b-me');

  await pick('w-computer'); // l'ordinateur a les Blancs : il commence, puis attend
  await app.waitText('.demo .mv', /^\s*1\. [\s\S]*L'ordinateur répond[\s\S]*À toi/);
  await app.tap('.demo .bd', 'a7', 'a6');
  await app.waitText('.demo .mv', /^\s*1\. Pion a6[\s\S]*L'ordinateur répond[\s\S]*À toi/);

  await pick('b-computer'); // les deux : la partie se déroule seule, pause l'arrête
  await page.waitForSelector(`${play}[aria-pressed=true]`);
  await app.waitText('.demo .mv', /^\s*[4-9]\. /);
  await page.click(play);
  await page.waitForSelector(`${play}[aria-pressed=false]`);
  const paused = await app.text('.demo .mv strong');
  await page.waitForTimeout(2500);
  assert.equal(await app.text('.demo .mv strong'), paused, 'rien ne bouge en pause');

  await page.reload(); // gardé, et toujours en pause
  await isOn('w-computer');
  await isOn('b-computer');
  assert.equal(await app.text('.demo .mv strong'), paused);
  await page.click(play);
  await page.waitForSelector(`${play}[aria-pressed=true]`);

  await pick('w-me'); // reprendre une couleur : l'autre reste à l'ordinateur
  await page.waitForSelector(`${play}[aria-pressed=false]`);
  await isOn('b-computer');
  await pick('b-me');
  await page.waitForTimeout(500);
  const free = await app.text('.demo .mv strong');
  await page.waitForTimeout(2500);
  assert.equal(await app.text('.demo .mv strong'), free);
  assert.deepEqual(app.errors, []);
  await app.close();
});
