import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGame } from '../../src/chess/analysis.js';
import { packAnalysis, trimPgn, unpackAnalysis } from '../../src/data/compact.js';
import { OWNER } from '../../src/config.js';
import { makeGame, QUEEN_BLUNDER } from '../games.js';

const EVALUATIONS = [
  { cp: 35, best: 'e2e4', pv: ['e2e4', 'e7e5', 'g1f3'] },
  { cp: -120, best: 'g8f6', pv: ['d7d5', 'h7h8'] }, // le meilleur coup n'ouvre pas toujours la suite
  { mate: 3, best: 'a7a8q', pv: ['a7a8q', 'b2b1n'] },
  { mate: -2, best: 'h8a1', pv: ['h8a1'] },
  { cp: 0, best: '', pv: [], over: true },
  { mate: -1, best: '', pv: [], over: true },
];

test('une analyse enregistrée se relit à l’identique, en prenant bien moins de place', () => {
  const analysis = { evs: EVALUATIONS };
  const packed = packAnalysis(analysis);
  assert.deepEqual(unpackAnalysis(packed), analysis);
  assert.ok(JSON.stringify(packed).length * 3 < JSON.stringify(analysis).length);
});

test('les analyses enregistrées par les versions d’avant restent lisibles', () => {
  const old = { evs: EVALUATIONS };
  assert.equal(unpackAnalysis(old), old);
  assert.equal(unpackAnalysis({ court: '%%%' }), null, 'illisible : à refaire');
  assert.equal(unpackAnalysis(null), null);
});

test('alléger un PGN ne change rien à la partie lue', () => {
  const { pgn } = makeGame({ id: 'dame', moves: QUEEN_BLUNDER, date: '2026.12.20' });
  const long = `[Event "Live Chess"]\n[Site "Chess.com"]\n[CurrentPosition "8/8/8 w - -"]\n[Timezone "UTC"]\n${pgn}`;
  const short = trimPgn(long);
  assert.doesNotMatch(short, /Event|Site|CurrentPosition|Timezone/);
  const { pgn: before, ...full } = parseGame(long, OWNER);
  const { pgn: after, ...light } = parseGame(short, OWNER);
  assert.deepEqual(light, full);
  assert.ok(after.length < before.length);
});
