// Accueil, progrès, et entraînements : coup sûr ou gaffe, série éclair, avantages à convertir, finales.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { makeGame, makeHistory, QUEEN_BLUNDER } from '../games.js';
import { openApp } from './helpers.js';

const history = makeHistory();
const stats = Object.fromEntries(
  history.map((_, i) => [`partie${i}`, [[i % 4 < 2 ? 11 : 12, 'piece_mal_posee']]]),
);

test('l’accueil propose la séance, montre la dernière partie et mène partout', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await app.waitText('#page', /Ta séance du jour/);
  await app.waitText(
    '#page',
    /Ton programme du jour[\s\S]*Ta séance du jour[\s\S]*Ta faille n° 1[\s\S]*Pièces laissées en prise/,
  );
  for (const [tab, title] of [
    ['problemes', /Problèmes/],
    ['parties', /Mes parties/],
    ['apprendre', /Apprendre/],
    ['jouer', /Jouer/],
    ['accueil', /Échecs/],
  ]) {
    await page.click(`[data-tab=${tab}]`);
    await app.waitText('#title', title);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390, tab);
  }
  await app.go('profil');
  await app.waitText('#page', /0 faute corrigée sur 40/);
  await app.waitText('#page', /Quand tu joues bien/);
  for (const screen of ['progres', 'temps', 'gagner', 'erreurs', 'defense', 'ouvertures']) {
    await app.go(screen);
    await page.waitForFunction(() => !document.querySelector('#page').innerText.includes('Un instant'));
  }
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('« Coup sûr ou gaffe » juge la réponse et compte dans la journée', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('seance-gaffe');
  await app.waitText('#xPanel', /Tu veux jouer/);
  await page.click('[data-act=blunder]');
  await app.waitText('#xPanel', /(Oui !|Non\.) (C'était une gaffe|Le coup était)/);
  await page.click('[data-act=follow]');
  await page.waitForSelector('#xSteps [data-n=next]:not([disabled])');
  await app.go('');
  await app.waitText('#page', /1 jour d'affilée[\s\S]*1 \/ 10/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('les exercices réussis donnent des étoiles, visibles sur l’accueil', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await page.evaluate(async () => {
    const { storage } = await import('./src/data/storage.js');
    await storage.set('competences', { pieces: 4 });
  });
  await page.reload();
  await page.waitForSelector('#lastGame');
  await app.go('progres');
  await app.waitText('#page', /Encore 1 exercice réussi avant la prochaine étoile/);
  await app.go('seance-gaffe');
  // La réponse dépend du coup tiré au sort : on dit « gaffe » jusqu'à la première bonne réponse.
  for (let tries = 0; tries < 8; tries++) {
    await page.click('[data-act=blunder]');
    await app.waitText('#xPanel', /(Oui !|Non\.) (C'était une gaffe|Le coup était)/);
    if (/Oui !/.test(await app.text('#xPanel'))) break;
    assert.doesNotMatch(await app.text('#xPanel'), /Nouvelle étoile/, 'rien pour une mauvaise réponse');
    await page.click('[data-act=next]');
  }
  assert.match(await app.text('#xPanel'), /Nouvelle étoile : Pièces laissées en prise/);
  await app.go('progres');
  await app.waitText('#page', /Encore 15 exercices réussis avant la prochaine étoile/);
  assert.equal(await page.locator('#page h3 .stars .on').count(), 1);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('la série éclair compte les réussites et s’arrête à la troisième erreur', async () => {
  const puzzles = JSON.parse(readFileSync(new URL('../../data/exercices.json', import.meta.url), 'utf8'));
  const app = await openApp({ months: { '2026/12': history }, stats });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('eclair');
  await page.click('[data-act=start]');
  /** Retrouve l'exercice affiché grâce aux cases occupées et au camp. */
  const current = async () => {
    const shown = await page.evaluate(() =>
      [...document.querySelectorAll('#rBoard [data-s]')]
        .filter((square) => square.querySelector('svg, use, img'))
        .map((square) => square.dataset.s)
        .sort()
        .join(),
    );
    return puzzles.find(({ fen }) => {
      const squares = [];
      fen
        .split(' ')[0]
        .split('/')
        .forEach((row, y) => {
          let x = 0;
          for (const char of row) {
            if (/\d/.test(char)) x += +char;
            else squares.push('abcdefgh'[x++] + (8 - y));
          }
        });
      return squares.sort().join() === shown;
    });
  };
  await page.waitForSelector('#rBoard [data-s]');
  const { line } = await current();
  await app.tap('#rBoard', line[0].slice(0, 2), line[0].slice(2, 4));
  if (line[0][4]) await page.click(`#rBoard [data-p=${line[0][4]}]`);
  await app.waitText('#rBar', /^1/);
  await page.clock.runFor(400);
  await page.clock.runFor(181_000); // le temps s'écoule
  await app.waitText('#rPanel', /Nouveau record[\s\S]*1 tactique trouvée/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('une partie gagnante perdue se rejoue contre l’ordinateur', async () => {
  const lost = makeGame({
    id: 'gachee',
    side: 'b',
    moves: `${QUEEN_BLUNDER} h3 Bxf3 Bxf3 Nf6`,
    date: '2026.12.20',
  });
  const app = await openApp({ months: { '2026/12': [lost] } });
  const { page } = app;
  await page.waitForSelector('#lastGame');
  await app.go('gagner');
  await app.waitText('#page', /1 partie à rejouer/);
  await page.click('[data-act=replay-0]');
  await app.waitText('#title', /Exercice/);
  await app.waitText('#pInfo', /Gagne cette position/);
  await page.click('#pResign');
  await page.click('#pResign');
  await app.waitText('#pNote', /Pas encore/);
  await page.click('#pAgain');
  await app.waitText('#pState', /À toi de jouer/);
  await page.click('#back');
  await app.waitText('#title', /Gagner mes parties gagnées/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

/** Reprend un exercice enregistré, comme après une fermeture de l'appli. */
async function resume(app, exercise) {
  await app.page.waitForSelector('#lastGame');
  await app.page.evaluate(
    async (data) => {
      const { storage } = await import(new URL('src/data/storage.js', location.href));
      await storage.set('jeu', data);
    },
    { level: 3, book: null, name: 'Exercice', ucis: [], ...exercise },
  );
  await app.go('jouer-position');
  await app.waitText('#pState', /À toi de jouer/);
}

test('une finale réussie est enregistrée, et une défense tenue donne la nulle', async () => {
  const app = await openApp({ months: { '2026/12': history }, stats });
  await resume(app, {
    fen: '4k3/8/R7/7R/8/8/8/4K3 w - - 0 1',
    side: 'w',
    exercise: { id: 'lecon/deux-tours', target: 'win' },
  });
  await app.tap('#pBoard', 'h5', 'h8');
  await app.page.click('#pUndo'); // pas encore mat : on reprend
  await app.waitText('#pState', /À toi de jouer/);
  await app.tap('#pBoard', 'h5', 'h7');
  await app.waitText('#pState', /À toi de jouer/);
  await app.tap('#pBoard', 'a6', 'a8');
  await app.waitText('#pState', /Gagné : mat/);
  await app.waitText('#pNote', /Objectif atteint/);
  await app.go('apprendre-finales');
  await app.waitText('#page', /Réussies : 1 sur/);
  await app.page.evaluate(() => (location.hash = 'jouer'));
  await app.page.click('#pNew');
  assert.deepEqual(app.errors, []);
  await app.close();

  const second = await openApp({ months: { '2026/12': history }, stats });
  await resume(second, {
    fen: '4k3/7R/r7/3KP3/8/8/8/8 b - - 0 1',
    side: 'b',
    exercise: { id: 'lecon/philidor', target: 'draw', hold: 1 },
  });
  await second.tap('#pBoard', 'a6', 'b6');
  await second.waitText('#pState', /Partie nulle : position tenue/);
  await second.waitText('#pNote', /Objectif atteint/);
  await second.close();
});
