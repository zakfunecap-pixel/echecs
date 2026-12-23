// Plusieurs joueurs : premier lancement, données séparées, données du propriétaire conservées.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OWNER } from '../../src/config.js';
import { makeGame, makeHistory } from '../games.js';
import { openApp } from './helpers.js';

const bobGames = [
  makeGame({ id: 'bob1', username: 'BOB', opponent: 'Carole', outcome: 'win', control: '600' }),
];

test('premier lancement : pseudo inconnu refusé, puis chacun ses parties et sa progression', async () => {
  const app = await openApp({ player: '', months: { '2026/12': makeHistory() }, rivals: { bob: bobGames } });
  const { page } = app;
  await app.waitText('#who', /Quel est ton pseudo/);
  assert.deepEqual(app.requests, [], 'aucune partie demandée avant le choix');
  await page.fill('#whoName', 'personne');
  await page.click('#whoGo');
  await app.waitText('#whoMsg', /Je ne trouve pas « personne »/);
  await page.fill('#whoName', 'bob');
  await page.click('#whoGo');
  await app.waitText('#page', /Carole/);
  assert.doesNotMatch(await app.text('#page'), /Bruno/);
  await app.waitText('#page', /Joueur\s+BOB/);
  assert.ok(app.requests.every((request) => request.startsWith('bob ')));

  await app.go('problemes');
  await app.waitText('#qPanel', /Ton score/);
  await page.click('#back');
  await page.click('[data-act=change]');
  await page.fill('#whoName', OWNER);
  await page.evaluate((name) => {
    localStorage.joueurs = JSON.stringify({
      ...JSON.parse(localStorage.joueurs),
      [name.toLowerCase()]: { name },
    });
  }, OWNER);
  await page.click('#whoClose');
  await page.click('#user'); // le même choix, en haut de l'écran
  await page.click(`#whoKnown [data-name=${OWNER}]`);
  await app.waitText('#page', /Bruno/);
  assert.doesNotMatch(await app.text('#page'), /Carole/);
  await page.click('[data-act=change]');
  await page.click('#whoKnown [data-name=BOB]');
  await app.waitText('#page', /Carole/);
  assert.doesNotMatch(await app.text('#page'), /Bruno/);
  const bases = await page.evaluate(async () => (await indexedDB.databases()).map(({ name }) => name).sort());
  assert.deepEqual(bases, ['echecs', 'echecs-bob']);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('mise à jour : les données enregistrées avant le pseudo restent au propriétaire', async () => {
  const app = await openApp({ months: { '2026/12': makeHistory() } });
  const { page } = app;
  await app.waitText('#page', /Bruno/);
  await page.evaluate(() => {
    localStorage.clear();
    return new Promise((resolve) => {
      const request = indexedDB.open('echecs');
      request.onsuccess = () => {
        const store = request.result.transaction('kv', 'readwrite').objectStore('kv');
        store.put(
          {
            rating: 1234,
            best: 1234,
            count: 9,
            solved: 5,
            streak: 0,
            bestStreak: 3,
            history: [],
            themes: {},
            missed: [],
            seen: [],
          },
          'problemes',
        ).onsuccess = resolve;
      };
    });
  });
  await page.addInitScript(() => localStorage.removeItem('joueur')); // comme avec l'ancienne version
  await page.reload();
  await app.waitText('#page', /Bruno/);
  await app.waitText('#page', new RegExp(`Joueur\\s+${OWNER}`));
  await app.go('problemes');
  await app.waitText('#qPanel', /1234/);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('compte sans partie : l’appli accueille et reste utilisable', async () => {
  const app = await openApp({ player: '', rivals: { nouveau: [] } });
  const { page } = app;
  await page.fill('#whoName', 'nouveau');
  await page.click('#whoGo');
  await app.waitText('#page', /Bienvenue NOUVEAU[\s\S]*Aucune partie trouvée/);
  for (const hash of [
    'progres',
    'profil',
    'erreurs',
    'apprendre-ouvertures',
    'apprendre-defense',
    'adversaires',
    'gagner',
    'temps',
  ]) {
    await app.go(hash);
    await page.waitForFunction(() => !/Un instant/.test(document.querySelector('#page').innerText));
  }
  await app.go('jouer');
  await app.waitText('#sLevel', /Niveau/);
  assert.deepEqual(app.errors, []);
  await app.close();
});
