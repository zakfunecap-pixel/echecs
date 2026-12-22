// Progrès, pendule, avantages à convertir et régularité.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGame } from '../../src/chess/analysis.js';
import { clockAdvice, clockReport } from '../../src/chess/clock.js';
import { biggestLead } from '../../src/chess/conversion.js';
import { errorTrend, ratings } from '../../src/chess/trends.js';
import { USERNAME } from '../../src/config.js';
import { streakOf } from '../../src/data/activity.js';
import { makeGame, makeHistory, QUEEN_BLUNDER } from '../games.js';

const parse = (options) => parseGame(makeGame(options).pgn, USERNAME);

test('repère un avantage qui dure, pas une prise aussitôt reprise', () => {
  const ahead = parse({ id: 'devant', side: 'b', moves: `${QUEEN_BLUNDER} h3 Bxf3` });
  assert.equal(biggestLead(ahead).lead, 8);
  assert.equal(biggestLead(parse({ id: 'egal', moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5' })), null);
});

/** Partie dont chaque coup de l'utilisateur prend `mine` secondes, et chaque coup adverse `theirs`. */
function timedGame(mine, theirs) {
  const game = parse({ id: `pendule${mine}`, moves: 'e4 e5', random: 50 });
  let index = 0;
  const left = [300, 300];
  const [headers, body] = game.pgn.split('\n\n');
  const timed = body.replace(/(?:[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?|O-O(?:-O)?)[+#]?/g, (san) => {
    const player = index++ % 2;
    left[player] -= player ? theirs : mine;
    return `${san} {[%clk 0:0${Math.floor(left[player] / 60)}:${left[player] % 60}]}`;
  });
  return { ...game, pgn: `${headers}\n\n${timed}` };
}

test('relie les erreurs au temps de réflexion', () => {
  const game = timedGame(1, 3);
  const report = clockReport([game], [{ game, ply: 21 }]);
  assert.equal(report.games, 1);
  assert.deepEqual([report.errors, report.quick, report.buckets[0].errors], [1, 1, 1]);
  assert.ok(report.lead > 0.1, 'deux secondes gagnées par coup');
  assert.match(clockAdvice({ errors: 40, quick: 20, lost: 20, lostOnTime: 1 }).title, /jouant vite/);
  assert.equal(clockAdvice({ errors: 5, quick: 5, lost: 3, lostOnTime: 3, leftWhenLost: 0.1 }), null);
});

test('suit le classement par cadence et les erreurs par tranche de parties', () => {
  const history = makeHistory()
    .map(({ pgn }) => parseGame(pgn, USERNAME))
    .sort((a, b) => b.end - a.end);
  const [blitz] = ratings(history);
  assert.deepEqual([blitz.pace, blitz.current, blitz.change], ['Blitz', 850, 0]);
  const trend = errorTrend(history, [{ game: history[0] }, { game: history[1] }]);
  assert.deepEqual(
    trend.map(({ value }) => value),
    [2 / 25],
  );
});

test('compte les jours d’affilée sans punir la journée en cours', () => {
  const now = new Date(2026, 11, 22, 9).getTime();
  assert.equal(streakOf({ '2026-12-21': 3, '2026-12-20': 1 }, now), 2);
  assert.equal(streakOf({ '2026-12-22': 1, '2026-12-21': 3, '2026-12-19': 1 }, now), 2);
  assert.equal(streakOf({ '2026-12-20': 1 }, now), 0);
});
