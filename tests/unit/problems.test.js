// Problèmes : score, choix du suivant, données livrées ; noms d'ouvertures.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bookKey, openingAt } from '../../src/chess/book.js';
import {
  bandsAround,
  OPENING_THEMES,
  pickProblem,
  rate,
  risingProblems,
  THEMES,
} from '../../src/chess/problems.js';
import { Chess } from '../../vendor/chess.js';

const DATA = new URL('../../data/', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, DATA), 'utf8'));
globalThis.fetch = async (path) => ({ ok: true, json: async () => read(path.replace('data/', '')) });

test('le score monte plus sur un problème dur, et bouge moins vite avec l’habitude', () => {
  assert.equal(rate(900, 900, true, 0), 930);
  assert.equal(rate(900, 900, false, 0), 870);
  assert.ok(rate(900, 1200, true, 0) > rate(900, 900, true, 0));
  assert.ok(rate(900, 900, true, 100) < rate(900, 900, true, 0));
  assert.equal(rate(2500, 500, true, 100), 2501);
  assert.equal(rate(400, 2000, false, 0), 400);
});

test('les tranches les plus proches du score passent d’abord', () => {
  assert.deepEqual(bandsAround(930).slice(0, 3), [900, 800, 1000]);
  assert.equal(bandsAround(3000)[0], 2100);
});

test('le problème choisi est proche du score, jamais vu, et respecte le thème', async () => {
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    const problem = await pickProblem({ rating: 930, seen });
    assert.ok(problem.rating >= 900 && problem.rating < 1000 && !seen.has(problem.id));
    seen.add(problem.id);
  }
  for (const theme of [...Object.keys(THEMES), ...Object.keys(OPENING_THEMES)]) {
    const { themes, rating } = await pickProblem({ rating: 930, seen, theme });
    assert.ok(themes.includes(theme));
    assert.ok(Math.abs(rating - 930) < 400, `${theme} : ${rating}`);
  }
});

test('la série éclair devient de plus en plus dure', async () => {
  const list = await risingProblems(550, 20);
  assert.equal(list.length, 20);
  for (const { fen, line } of list)
    assert.ok(new Chess(fen).moves({ verbose: true }).some(({ lan }) => lan === line[0]));
});

test('les problèmes livrés sont jouables, uniques et sans donnée de joueur', () => {
  const ids = new Set();
  for (const [band, packs] of Object.entries(read('problemes/index.json'))) {
    for (let i = 0; i < packs; i++) {
      const rows = read(`problemes/${band}/${i}.json`);
      for (const row of rows) {
        assert.equal(row.length, 5);
        assert.ok(row[3] >= +band && row[3] < +band + 100);
        assert.ok(!ids.has(row[0]));
        ids.add(row[0]);
      }
      const [, fen, moves] = rows[0];
      const chess = new Chess(fen);
      for (const uci of moves.split(' '))
        chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    }
  }
});

test('nomme l’ouverture et repère la sortie des coups connus', () => {
  const chess = new Chess();
  const fens = [chess.fen()];
  for (const san of ['e4', 'c5', 'Nf3', 'e6', 'Ke2', 'h5']) {
    chess.move(san);
    fens.push(chess.fen());
  }
  const book = read('noms-ouvertures.json');
  assert.ok(book[bookKey(fens[2])]);
  const { name, last } = openingAt(fens, book);
  assert.match(name, /^Défense sicilienne/);
  assert.equal(last, 4);
  assert.equal(openingAt([fens[0]], {}), null);
});
