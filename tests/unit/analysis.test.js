import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  gradeMove,
  lastingGain,
  materialBalance,
  parseGame,
  playLine,
  plies,
  readPaste,
  review,
  START_FEN,
} from '../../src/chess/analysis.js';
import { classify } from '../../src/chess/mistakes.js';
import { OWNER as USERNAME } from '../../src/config.js';
import { makeGame, QUEEN_BLUNDER } from '../games.js';

const AFTER_NC6 = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3';

test('un début que chess.com ne sait pas nommer reste lisible', () => {
  const { pgn } = makeGame({ id: 'rare', moves: 'h3 h6' });
  const url = '[ECOUrl "https://www.chess.com/openings/Undefined"]\n';
  assert.equal(parseGame(url + pgn.replace(/\[ECOUrl .*\n/, ''), USERNAME).opening, 'Début inhabituel');
});

test('lit les informations d’une partie', () => {
  const { pgn } = makeGame({ id: 'abc-1', side: 'b', outcome: 'win', control: '180+2' });
  const game = parseGame(pgn, USERNAME);
  assert.equal(game.id, 'abc-1');
  assert.equal(game.side, 'b');
  assert.equal(game.outcome, 'win');
  assert.equal(game.opp, 'Alice');
  assert.equal(game.tc, 'Blitz 3+2');
  assert.equal(new Date(game.end).toISOString(), '2026-12-10T10:00:00.000Z');
});

test('ignore les variantes et les PGN incomplets', () => {
  assert.equal(parseGame('[Variant "Chess960"]\n[White "a"]\n[Black "b"]\n\n1. e4 *', USERNAME), null);
  assert.equal(parseGame('1. e4 e5', USERNAME), null);
});

test('lit plusieurs PGN collés, et une réponse JSON', () => {
  const games = ['a1', 'a2'].map((id) => makeGame({ id }));
  assert.equal(readPaste(games.map((game) => game.pgn).join('\n'), USERNAME).length, 2);
  assert.equal(readPaste(JSON.stringify({ games }), USERNAME).length, 2);
  assert.equal(readPaste('bonjour', USERNAME).length, 0);
});

test('compte le matériel', () => {
  assert.equal(materialBalance(START_FEN, 'w'), 0);
  assert.equal(materialBalance('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1', 'b'), -9);
});

test('une dame perdue est une gaffe, classée « pièce posée sur une case attaquée »', () => {
  const [move] = playLine(AFTER_NC6, ['h5f7']);
  const before = { cp: 20, best: 'f1c4', pv: ['f1c4', 'g7g6'] };
  const after = { cp: -800, best: 'e8f7', pv: ['e8f7', 'g1f3', 'g8f6', 'd2d3', 'd7d5'] };
  const graded = gradeMove({ ...move, uci: move.lan, mine: true }, before, after);
  assert.equal(graded.kind, 'blunder');
  assert.match(graded.text, /laisse prendre la dame en f7 par le roi/);
  assert.equal(classify(graded, before, after), 'piece_mal_posee');
});

test('le meilleur coup n’est jamais une erreur', () => {
  const [move] = playLine(START_FEN, ['e2e4']);
  const graded = gradeMove(
    { ...move, uci: move.lan, mine: true },
    { cp: 300, best: 'e2e4', pv: ['e2e4'] },
    { cp: 0, best: 'e7e5', pv: ['e7e5'] },
  );
  assert.equal(graded.kind, 'best');
});

test('ne compte pas une pièce rendue plus loin dans la variante', () => {
  // Les blancs prennent en c6, les noirs reprennent.
  const fen = 'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1';
  const line = playLine(fen, ['b5c6', 'd7c6', 'd2d3', 'f7f6', 'e1g1', 'c8g4']);
  assert.equal(lastingGain(fen, line, 'w'), 0);
});

test('explique une défaite à partir du tournant', () => {
  const game = parseGame(makeGame({ id: 'dame', moves: QUEEN_BLUNDER }).pgn, USERNAME);
  const moves = plies(game);
  const evs = moves.map((move, i) => ({ cp: i < 5 ? 20 : -800, best: move.uci, pv: [move.uci] }));
  evs[4] = { cp: 20, best: 'f1c4', pv: ['f1c4'] };
  evs.push({ cp: -800, best: '', pv: [] });
  const report = review(game, moves, evs);
  assert.equal(report.key.san, 'Qxf7+');
  assert.equal(report.errors.length, 1);
  assert.match(report.why.join(' '), /au coup 3 : dame prend f7/);
});
