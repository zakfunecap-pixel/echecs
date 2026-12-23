// Progrès, pendule, avantages à convertir et régularité.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGame, plies } from '../../src/chess/analysis.js';
import { clockAdvice, clockReport } from '../../src/chess/clock.js';
import { biggestLead } from '../../src/chess/conversion.js';
import { habitsOf, momentsOf, traitsOf } from '../../src/chess/habits.js';
import { errorTrend, ratings } from '../../src/chess/trends.js';
import { OWNER as USERNAME } from '../../src/config.js';
import { streakOf } from '../../src/data/activity.js';
import { addPoint, skillLevel, STARS } from '../../src/data/skills.js';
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

test('donne une étoile à chaque palier d’exercices réussis', () => {
  assert.deepEqual(skillLevel('mat'), { stars: 0, left: STARS[0], share: 0 });
  const won = Array.from({ length: STARS.at(-1) }, () => addPoint('mat'));
  assert.deepEqual(
    won.flatMap((star, i) => (star ? [[i + 1, star]] : [])),
    STARS.map((needed, i) => [needed, i + 1]),
  );
  assert.deepEqual(skillLevel('mat'), { stars: 3, left: 0, share: 1 });
  assert.equal(addPoint('ouverture'), 0, 'seules les failles ont des étoiles');
});

test('décrit un coup par ses traits', () => {
  const moves = plies(parse({ id: 'traits', moves: 'e4 d5 Qh5 dxe4 Qd1 Nf6' }));
  assert.deepEqual(traitsOf(moves, 4, 'w'), ['piece-Q', 'recul', 'reponse', 'ouverture']);
  assert.deepEqual(traitsOf(moves, 3, 'b'), ['prise', 'ouverture']);
});

test('ne retient une habitude que si elle dépasse nettement la moyenne', async () => {
  // Seize parties où le coup de dame est toujours la faute, et les autres coups jamais.
  const games = Array.from({ length: 16 }, (_, i) =>
    parse({ id: `habitude${i}`, moves: 'e4 e5 Qh5 Nc6 Qxf7+ Kxf7 Nf3 d6 Be2 Bg4 O-O Nf6 d3 h6' }),
  );
  const { habits, mean, taken, taker, punished } = await habitsOf(
    games,
    games.map((game) => ({ game, ply: 5 })),
  );
  assert.equal(habits.find(({ key }) => key === 'piece-Q').count, 16);
  assert.ok(!habits.some(({ key }) => key === 'piece-N'));
  assert.ok(mean > 14 && mean < 15, 'une faute sur sept coups');
  assert.deepEqual([punished, taken[0], taker[0]], [16, 'q', 'K']);
  assert.deepEqual((await habitsOf(games.slice(0, 3), [{ game: games[0], ply: 5 }])).habits, []);
});

test('compare les parties jouées après une défaite et après un gain', () => {
  const at = (time, outcome) => parse({ id: `suite${time}`, time: `10:${time}:00`, outcome });
  const moments = momentsOf([at('00', 'loss'), at('10', 'loss'), at('20', 'win'), at('55', 'win')]);
  assert.deepEqual([moments['apres-defaite'].count, moments['apres-defaite'].score], [2, 0.5]);
  assert.equal(moments['deux-defaites'].count, 1);
  assert.equal(moments['apres-gain'], undefined, 'la dernière partie ouvre une nouvelle séance');
});
