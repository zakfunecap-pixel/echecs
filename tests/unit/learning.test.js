import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGame, playLine } from '../../src/chess/analysis.js';
import { facedOpenings, facedPositions } from '../../src/chess/defence.js';
import { describeMove } from '../../src/chess/lines.js';
import { adviceFor } from '../../src/chess/mistakes.js';
import { adjust, levelFor, pickMove } from '../../src/chess/opponent.js';
import { chooseOpenings, openingOf, openingResults } from '../../src/chess/repertoire.js';
import { planAgainst, scout } from '../../src/chess/scouting.js';
import { OWNER as USERNAME } from '../../src/config.js';
import { monthKey } from '../../src/data/chesscom.js';
import { pastMonths } from '../../src/data/history.js';
import { nextReview, pickFresh, recordReview } from '../../src/data/progress.js';
import { makeGame, makeHistory } from '../games.js';

const history = makeHistory()
  .map(({ pgn }) => parseGame(pgn, USERNAME))
  .sort((a, b) => b.end - a.end);
const DAY = 24 * 3600_000;

test('reconnaît l’ouverture d’une partie', () => {
  const idOf = (side, moves) =>
    openingOf(parseGame(makeGame({ id: moves.replaceAll(' ', '-'), side, moves }).pgn, USERNAME));
  assert.equal(idOf('w', 'd4 e5 dxe5 Nc6'), 'englund');
  assert.equal(idOf('w', 'd4 e6 c4 d5'), 'gambit-dame');
  assert.equal(idOf('b', 'e4 c5 Nf3 Nc6 d4 cxd4'), 'sicilienne-ouverte');
  assert.equal(idOf('b', 'e4 c5 Nf3 Nc6 Bc4 e6'), 'sicilienne-fou');
  assert.equal(idOf('b', 'h3 c5 Nf3 Nc6'), 'debuts-rares');
});

test('met en avant l’ouverture où les résultats sont faibles, et l’écart habituel', async () => {
  const results = await openingResults({ recent: history, errors: [] });
  const weak = results.get('d4-e6');
  assert.equal(weak.count, 10);
  assert.equal(weak.score, 0);
  assert.ok(weak.isWeak);
  assert.equal(weak.deviation.played.san, 'e3');
  assert.equal(weak.deviation.expected.san, 'c4');

  const choices = chooseOpenings(results, 'pieces', () => false);
  assert.deepEqual(choices[0], { id: 'd4-e6', reason: 'weak' });
  assert.ok(choices.some((choice) => choice.id === 'caro-kann' && choice.reason === 'new'));
  // Une fois sue, elle laisse la place à une autre.
  const later = chooseOpenings(results, 'pieces', (id) => id === 'd4-e6');
  assert.ok(!later.some((choice) => choice.id === 'd4-e6'));
});

test('le conseil ne change pas pour un petit écart', () => {
  assert.equal(adviceFor({ pieces: 30, tactique: 33 }, 'pieces'), 'pieces');
  assert.equal(adviceFor({ pieces: 30, tactique: 40 }, 'pieces'), 'tactique');
  assert.equal(adviceFor({ position: 90, mat: 2 }), 'mat');
});

test('un exercice réussi ne revient plus, un exercice raté revient plus tard', () => {
  const items = Array.from({ length: 6 }, (_, i) => ({ id: `essai/${i}` }));
  recordReview('essai/0', true);
  recordReview('essai/1', false);
  const ids = (count, now) => pickFresh(items, count, now).map(({ id }) => id.at(-1));
  assert.deepEqual(ids(6), ['2', '3', '4', '5']);
  assert.deepEqual(ids(3, Date.now() + DAY), ['2', '3', '1']);
  assert.deepEqual(ids(6, Date.now() + 40 * DAY), ['2', '3', '4', '5', '1']);
});

test('espace les révisions réussies et ramène vite les échecs', () => {
  const start = { level: 0, due: 0, tries: 0, last: 0 };
  const first = nextReview(start, true, 1000);
  assert.deepEqual([first.level, first.due], [1, 1000 + DAY]);
  const early = nextReview(first, true, 2000);
  assert.equal(early.level, 1, 'réviser en avance ne fait pas monter');
  const second = nextReview(first, true, first.due);
  assert.equal(second.due, first.due + 3 * DAY);
  assert.deepEqual([nextReview(second, false, 5).level, nextReview(second, false, 5).due], [1, 5]);
});

test('explique une suite sans inventer', () => {
  const fen = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3';
  const moves = playLine(fen, ['f1c4', 'g7g6', 'h5f3']);
  const notes = moves.map((move, i) => describeMove(move, moves[i - 1]));
  assert.match(notes[0], /menace mat par dame prend f7/);
  assert.match(notes[1], /attaque la dame en h5/);
  assert.match(notes[2], /met la dame à l'abri/);
});

test('l’ordinateur le plus fort joue toujours le meilleur coup', () => {
  const moves = [
    { move: 'a', cp: 50 },
    { move: 'b', cp: -300 },
  ];
  assert.equal(pickMove(moves, 0.1, 0.99), 'a');
  assert.equal(pickMove(moves, 100, 0.99), 'b');
  assert.equal(pickMove(moves, 3, 0.99), 'a');
});

test('ne donne pas de conseil contre un adversaire sans assez de parties', () => {
  const duels = history.filter((game) => game.opp === 'David').slice(0, 3);
  assert.deepEqual(planAgainst(scout('David', duels, [], new Map())), { attack: [], defend: [] });
});

test('repère le début le moins réussi d’un adversaire', () => {
  const games = Array.from({ length: 12 }, (_, i) =>
    makeGame({
      id: `duel${i}`,
      side: 'w',
      moves: i < 6 ? 'd4 e6 c4 d5' : 'd4 d5 c4 c6',
      outcome: i < 6 ? 'win' : 'loss',
    }),
  ).map(({ pgn }) => parseGame(pgn, USERNAME));
  const portrait = scout('Alice', games, [], new Map());
  assert.equal(portrait.asBlack.length, 2);
  const { attack, defend } = planAgainst(portrait);
  assert.match(attack.join(), /pion e6 contre pion d4 \(0 % des points sur 6 parties/);
  assert.match(defend.join(), /pion d5 contre pion d4 \(100 % des points sur 6 parties/);
});

test('liste les mois de l’historique, sans le mois en cours', () => {
  const now = new Date('2026-12-22T10:00:00Z');
  const months = pastMonths(now);
  assert.equal(monthKey(now), '2026/12');
  assert.equal(months[0], '2026/11');
  assert.equal(months.at(-1), '2025/05');
});

test('trouve les positions qui reviennent et coûtent des points', async () => {
  const positions = await facedPositions({ games: history, errors: [], minimum: 4 });
  const [worst] = positions;
  assert.equal(worst.text, 'd4 e6 e3 d5');
  assert.deepEqual([worst.count, worst.score, worst.side], [10, 0, 'w']);
  for (const { text } of positions) {
    assert.equal(positions.filter((other) => other.text.startsWith(text)).length, 1, `${text} en double`);
  }
  const openings = await facedOpenings(history);
  assert.deepEqual(
    openings.map(({ count }) => count),
    [10, 10, 10, 10],
  );
});

test('compte les parties d’un ami seulement là où l’utilisateur joue pareil', async () => {
  const friendGame = (id, moves) =>
    parseGame(makeGame({ id, username: 'Alice', opponent: 'Zoe', side: 'b', moves }).pgn, 'Alice');
  const others = [friendGame('zoe1', 'd4 f5 c4 e6'), friendGame('zoe2', 'd4 e6 e3 b6 Nf3 Bb7')];
  const positions = await facedPositions({ games: history, others, errors: [], minimum: 1 });
  assert.ok(
    positions.every(({ text }) => !text.startsWith('d4 f5')),
    'c4 après f5 : jamais joué par l’utilisateur',
  );
  const seen = positions.find(({ text }) => text === 'd4 e6 e3 b6');
  assert.deepEqual([seen.count, seen.elsewhere], [0, 1]);
});

test('le niveau monte après une victoire, descend après deux défaites de suite', () => {
  let strength = { level: 7, auto: true, losses: 0 };
  const play = (outcome, isHelped) => (strength = adjust(strength, outcome, isHelped)).level;
  assert.deepEqual([play('win'), play('loss'), play('loss'), play('loss')], [8, 8, 7, 7]);
  assert.equal(play('win', true), 7, 'une victoire aidée ne compte pas');
  assert.equal(adjust({ level: 20, auto: true, losses: 0 }, 'win').level, 20);
  assert.equal(adjust({ level: 5, auto: false, losses: 0 }, 'win').level, 5);
  assert.ok(levelFor(600) < levelFor(850) && levelFor(850) < levelFor(1200));
});
