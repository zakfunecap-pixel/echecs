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
  await app.waitText('#page', /Salut BOB/);
  assert.ok(app.requests.every((request) => request.startsWith('bob ')));

  await app.go('problemes');
  await app.waitText('#qPanel', /Ton score/);
  await page.click('#settings');
  await app.waitText('#page', /Joueur\s+BOB/);
  await page.click('[data-act=change]');
  await page.fill('#whoName', OWNER);
  await page.evaluate((name) => {
    localStorage['v2.joueurs'] = JSON.stringify({
      ...JSON.parse(localStorage['v2.joueurs']),
      [name.toLowerCase()]: { name },
    });
  }, OWNER);
  await page.click('#whoClose');
  await page.click('[data-act=change]');
  await page.click(`#whoKnown [data-name=${OWNER}]`);
  await app.waitText('#page', /Bruno/);
  assert.doesNotMatch(await app.text('#page'), /Carole/);
  await page.click('#settings');
  await page.click('[data-act=change]');
  await page.click('#whoKnown [data-name=BOB]');
  await app.waitText('#page', /Carole/);
  assert.doesNotMatch(await app.text('#page'), /Bruno/);
  const bases = await page.evaluate(async () => (await indexedDB.databases()).map(({ name }) => name).sort());
  assert.deepEqual(bases, ['echecs2', 'echecs2-bob']);
  assert.deepEqual(app.errors, []);
  await app.close();
});

test('la version 2 reprend les données de la première, sans y toucher', async () => {
  const app = await openApp({ months: { '2026/12': makeHistory() } });
  const { page } = app;
  await app.waitText('#page', /Bruno/);
  const first = {
    rating: 1234,
    best: 1234,
    count: 9,
    solved: 5,
    streak: 0,
    bestStreak: 3,
    history: [],
    themes: {},
  };
  await page.goto(`${app.url}src/config.js`); // même origine, sans l'appli
  await page.evaluate(async (problemes) => {
    localStorage.clear();
    await new Promise((resolve) => (indexedDB.deleteDatabase('echecs2').onsuccess = resolve));
    await new Promise((resolve) => {
      const request = indexedDB.open('echecs', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('kv');
      request.onsuccess = () => {
        const change = request.result.transaction('kv', 'readwrite');
        change.objectStore('kv').put({ ...problemes, missed: [], seen: [] }, 'problemes');
        change.oncomplete = () => resolve(request.result.close());
      };
    });
  }, first);
  await page.addInitScript(() => localStorage.removeItem('joueur')); // comme au tout début de la première version
  await page.goto(app.url);
  await app.waitText('#page', /Bruno/);
  await app.waitText('#page', new RegExp(`Salut ${OWNER}`));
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
