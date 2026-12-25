// Liste, chargement automatique, analyse et essai de coups.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeGame, makeHistory, QUEEN_BLUNDER } from '../games.js';
import { openApp } from './helpers.js';

test('charge le mois en cours, puis la nouvelle partie au retour dans l’appli', async () => {
  const first = makeGame({ id: 'premiere', opponent: 'Bruno', outcome: 'win' });
  const app = await openApp({ months: { '2026/12': [first] } });
  const { page } = app;
  await app.waitText('#lastGame', /Bruno/);
  assert.equal(app.requests[0], 'smarter_93 2026/12', 'le mois en cours d’abord');
  assert.ok(app.requests.length <= 4, 'puis trois mois au plus, au premier lancement');

  const lost = makeGame({ id: 'nouvelle', moves: QUEEN_BLUNDER, date: '2026.12.22' });
  app.months['2026/12'] = [first, lost];
  await app.leaveAndReturn(5);
  await app.waitText('#lastGame', /Perdu.*Alice|Alice/);
  await app.waitText('#lastGame', /tournant, au coup 3 : dame prend f7/); // analysée sans rien toucher
  // L'écran reste allumé : une partie publiée bien plus tard arrive aussi, sans rien toucher.
  for (let i = 0; i < 30; i++) {
    await page.clock.fastForward(5 * 60_000 + 1000);
    await page.waitForTimeout(30);
  }
  const count = app.requests.length;
  await page.clock.fastForward(5 * 60_000 + 1000);
  await app.waitText('#info', /Je continue de chercher/);
  while (app.requests.length === count) await page.waitForTimeout(20);
  assert.deepEqual(app.errors, []);
  await page.click('#lastGame');
  await app.waitText('#why', /Pourquoi tu as perdu/);
  await page.click('#errs [data-go^=seance-partie]');
  await app.waitText('#xPanel', /Ton adversaire joue/); // les derniers coups sont rejoués
  await app.waitText('#xPanel', /tu as joué la flèche rouge\. Trouve mieux/);
  assert.equal(await page.locator('#xBoard [data-arrow=bad]').count(), 1);
  await page.click('#xSteps [data-n=prev]');
  await app.waitText('#xPanel', /Le coup de ton adversaire|Ton coup/);
  await page.click('#xSteps [data-n=next]');
  await app.waitText('#xPanel', /À toi de jouer/);
  await page.click('[data-act=solution]');
  await page.waitForSelector('#xBoard [data-arrow=best]');
  await page.click('#back');
  await app.waitText('#why', /Pourquoi tu as perdu/);
  await app.close();
});

test('une requête figée n’empêche pas la vérification suivante', async () => {
  const first = makeGame({ id: 'une' });
  const app = await openApp({ months: { '2026/12': [first] } });
  await app.waitText('#info', /vérifié à/);
  const count = app.requests.length;
  app.isFrozen = true;
  await app.leaveAndReturn(5);
  await app.waitText('#info', /Recherche/);
  while (app.requests.length === count) await app.page.waitForTimeout(20); // la requête doit être partie, et figée
  app.isFrozen = false;
  app.months['2026/12'] = [first, makeGame({ id: 'deux', opponent: 'Bruno', date: '2026.12.22' })];
  // Le délai d'abandon suit l'horloge réelle du navigateur : l'appli doit s'en remettre seule.
  await app.page.waitForFunction(() => /injoignable/.test(document.querySelector('#info').innerText), null, {
    timeout: 60_000,
  });
  await app.page.clock.fastForward(15_000); // sans aucun geste : l'appli réessaie d'elle-même
  await app.waitText('#lastGame', /Bruno/);
  await app.page.click('#missing');
  await app.waitText('#msg', /jusqu'à 12 heures.*Dernière partie reçue : .* à \d\d:\d\d/);
  await app.close();
});

test('s’arrête plusieurs heures quand chess.com refuse', async () => {
  const app = await openApp({ months: { '2026/12': [makeGame({ id: 'une' })] } });
  await app.waitText('#lastGame', /Alice/);
  app.status = 403;
  await app.leaveAndReturn(5);
  await app.waitText('#info', /demande de patienter. Nouvel essai à partir de \d\d:\d\d/);
  const count = app.requests.length;
  await app.leaveAndReturn(30);
  await app.waitText('#info', /demande de patienter/);
  assert.equal(app.requests.length, count, 'aucune requête pendant la pause');
  app.status = 200;
  await app.leaveAndReturn(6 * 60);
  await app.waitText('#info', /vérifié à/);
  await app.close();
});

test('colle une partie sans créer de doublon', async () => {
  const app = await openApp({ months: { '2026/12': [makeGame({ id: 'une' })] } });
  const { page } = app;
  await app.waitText('#lastGame', /Alice/);
  const pasted = makeGame({ id: 'copie', opponent: 'Chloe', moves: QUEEN_BLUNDER, date: '2026.12.21' });
  const text = pasted.pgn.replace(/\[Link.*\n/, '');
  await page.evaluate((value) => navigator.clipboard.writeText(value), text);
  await app.go('parties');
  await page.click('#missing');
  await app.waitText('#title', /Chloe/); // la partie collée s'ouvre
  await page.click('#back');
  await app.waitText('#rows', /Chloe/);
  assert.equal(await page.locator('#rows .row').count(), 2);
  app.months['2026/12'].push(pasted);
  await app.leaveAndReturn(5);
  await app.waitText('#info', /1 nouvelle, vérifié/);
  assert.equal(await page.locator('#rows .row').count(), 2);
  await app.close();
});

test('filtre par période et par résultat', async () => {
  const history = makeHistory();
  const app = await openApp({ months: { '2026/12': history } });
  const { page } = app;
  await page.click('[data-tab=parties]');
  await app.waitText('#filters', /40 parties/);
  await page.selectOption('#filters select', '2026/11');
  await app.waitText('#filters', /10 parties/);
  await page.click('#filters [data-outcome=win]');
  const results = await page.locator('#rows .res').allInnerTexts();
  assert.ok(results.length > 0 && results.every((text) => text === 'Gagné'));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await app.close();
});

test('depuis une faute : suite expliquée, puis essai de ses propres coups', async () => {
  const game = makeGame({ id: 'dame', moves: QUEEN_BLUNDER, date: '2026.12.20' });
  const app = await openApp({ months: { '2026/12': [game] } });
  const { page } = app;
  await app.waitText('#lastGame', /Alice/);
  await app.go('g-dame');
  await app.waitText('#verdict', /3\. Dame prend f7 Gaffe/);
  assert.match(await app.text('#verdict'), /Il fallait jouer.*Erreur 1 sur \d/);
  assert.equal(await page.locator('#board [data-arrow]').count(), 2, 'coup joué et meilleur coup');
  // Autour de la faute : ▶ la montre jouée, ◀ ◀ remonte avant, puis « ‹ Erreur » ou « Erreur › » y revient.
  const step = (name) => page.click(`#steps [data-n=${name}]`);
  await step('next');
  await page.waitForSelector('[data-mode=moves][aria-pressed=true]');
  await page.click('#jumps [data-jump="-1"]');
  await page.waitForSelector('[data-mode=errors][aria-pressed=true]');
  await step('prev');
  await page.click('#jumps [data-jump="1"]');
  await app.waitText('#verdict', /3\. Dame prend f7 Gaffe/);
  await step('last');
  assert.ok(await page.locator('#steps [data-n=next]').isDisabled());
  await step('play'); // au bout de la partie, l'ordinateur continue au lieu de remonter au début
  await page.waitForSelector('#tools [data-act=quit]');
  await page.click('#tools [data-act=quit]');
  assert.ok(await page.locator('#steps [data-n=next]').isDisabled(), 'on retrouve la fin de la partie');
  await page.click('[data-mode=errors]');
  await app.waitText('#verdict', /3\. Dame prend f7 Gaffe/);
  await page.click('[data-mode=moves]');
  await step('first');
  await app.waitText('#verdict', /Position de départ/);
  await page.click('#steps [data-n=play]'); // lecture automatique
  await app.waitText('#verdict', /Partie du pion roi/);
  await app.waitText('#verdict', /2\. /);
  await page.click('#steps [data-n=play]');
  await page.click('[data-mode=errors]');
  await app.waitText('#verdict', /3\. Dame prend f7 Gaffe/);

  await page.click('[data-act=best]');
  await app.waitText('#verdict', /Et ensuite/);
  // La suite se déroule toute seule, sans que les boutons quittent l'échiquier.
  await app.waitText('#verdict', /le dernier en premier/);
  const place = await page.evaluate(() => {
    const [board, tools] = ['#board', '#tools'].map((id) =>
      document.querySelector(id).getBoundingClientRect(),
    );
    return { isBelow: tools.top >= board.bottom, isVisible: tools.height > 0 && tools.bottom <= innerHeight };
  });
  assert.deepEqual(place, { isBelow: true, isVisible: true }, 'boutons sous l’échiquier, sans défiler');
  await step('play'); // pause
  await page.waitForSelector('#steps [data-n=play][aria-pressed=false]');
  await page.click('#tools [data-act=w-me]');
  await page.click('#tools [data-act=b-me]');
  await step('first');
  await app.tap('#board', 'h5', 'f3'); // son propre coup, noté
  await app.waitText('#verdict', /Dame f3 (Très bon|Bon|Impr|Err|Gaf)/);
  // Les deux couleurs à l'ordinateur : il continue après ce coup, sans revenir en arrière.
  await page.click('#tools [data-act=w-computer]');
  await page.click('#tools [data-act=b-computer]');
  await app.waitText('#verdict', /^\s*4\. [\s\S]*le dernier en premier[\s\S]*3\. Dame f3/);
  await step('play');
  await page.waitForSelector('#steps [data-n=play][aria-pressed=false]');
  // Les trois essais se comparent : le sien, celui de l'ordinateur et le coup de la partie.
  assert.match(
    await app.text('.tries'),
    /Toi\s*3\. Dame f3\s*\d+ %[\s\S]*Ordi[\s\S]*Partie\s*3\. Dame prend f7\s*\d+ %/,
  );
  await page.click('.tries [data-try="0"]');
  await app.waitText('#verdict', /^\s*3\. (?!Dame)/);
  await page.click('#tools [data-act=quit]');
  await app.waitText('#verdict', /3\. Dame prend f7 Gaffe/);

  // Un coup touché dans l'explication ouvre la suite à cet endroit.
  await app.waitText('#verdict', /Ce qu'il fallait jouer[\s\S]*Ce qui arrive après ton coup/);
  await page.click('[data-story=punish][data-at="1"]');
  await app.waitText('#verdict', /^\s*3\. Roi prend f7/);
  await page.click('#tools [data-act=quit]');

  await page.click('[data-act=explore]');
  await app.tap('#board', 'h5', 'f7'); // la même faute
  await app.waitText('#verdict', /Dame prend f7 Gaffe/);
  await app.waitText('#verdict', /L'ordinateur répond roi prend f7/);
  await step('first'); // revoir son essai sans l'effacer
  assert.ok(await page.locator('#steps [data-n=prev]').isDisabled());
  await step('last');
  await step('first');
  await app.tap('#board', 'h5', 'f3'); // un autre coup depuis là remplace le premier essai
  await app.waitText('#verdict', /Dame f3/);
  await app.waitText('#verdict', /L'ordinateur répond (?!roi prend f7)/);
  await page.click('[data-act=undo]');
  await app.tap('#board', 'f1', 'c4');
  await app.waitText('#verdict', /Fou c4 (Très bon|Bon) coup/);
  await app.waitText('#verdict', /À toi\./);
  await page.click('[data-act=bestMove]'); // un seul coup, et l'adversaire y répond
  await app.waitText('#verdict', /^\s*\d+\. [\s\S]*L'ordinateur répond[\s\S]*À toi\./);
  await page.click('#tools [data-act=quit]');
  await app.waitText('#verdict', /3\. Dame prend f7 Gaffe/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('revoir une partie : pas de boutons en double, et « Essayer mes coups » fait tout', async () => {
  const game = makeGame({ id: 'revue', moves: QUEEN_BLUNDER, date: '2026.12.22' });
  const app = await openApp({ months: { '2026/12': [game] } });
  const { page } = app;
  await app.waitText('#lastGame', /tournant/);
  await page.click('#lastGame');
  const buttons = () => page.locator('#acts button').allInnerTexts();
  const fault = ['Voir le bon coup', 'Ce que je risque', 'Essayer mes coups', "Jouer contre l'ordi"];
  await app.waitText('#acts', /Ce que je risque/);
  assert.deepEqual(await buttons(), fault, 'une faute');
  await page.click('[data-mode=moves]'); // coup par coup : on part de la position d'avant la faute
  await page.click('#steps [data-n=next]');
  await app.waitText('#acts', /Ce que je risque/);
  assert.deepEqual(await buttons(), fault);

  await page.click('#moves [data-i="1"]'); // le premier coup de la partie
  await app.waitText('#verdict', /1\. Pion e4/);
  const [first, ...others] = await buttons();
  assert.equal(first, 'Essayer mes coups');
  assert.ok(others.every((name) => name === 'Voir le bon coup'));

  await page.click('[data-act=explore]');
  await app.waitText('#verdict', /^\s*1\. (?!Pion e4)/); // l'ordinateur répond au coup de la partie
  await page.click('#tools [data-act=bestMove]');
  await app.waitText('#verdict', /L'ordinateur répond[\s\S]*À toi\./);
  const play = '#steps [data-n=play]';
  await page.click('#tools [data-act=w-computer]'); // les deux couleurs à l'ordinateur : il déroule la suite
  await page.waitForSelector(`${play}[aria-pressed=true]`);
  await app.waitText('#verdict', /^\s*[4-9]\. /);
  await page.click(play);
  await page.waitForSelector(`${play}[aria-pressed=false]`);
  const paused = await app.text('#verdict h2');
  await page.click('#steps [data-n=prev]');
  await page.waitForFunction((text) => document.querySelector('#verdict h2').innerText !== text, paused);
  await page.click('#tools [data-act=quit]');
  await app.waitText('#verdict', /1\. Pion e4/);
  assert.deepEqual(app.errors, []);
  await app.close();
});
