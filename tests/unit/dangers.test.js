import assert from 'node:assert/strict';
import test from 'node:test';
import { dangerArrows, dangersFor, describeDanger } from '../../src/chess/dangers.js';

const first = (fen, side) => dangersFor(fen, side)[0];
const arrowsOf = (danger) => dangerArrows(danger).map(({ from, to }) => from + to);

test('fou et dame qui visent un pion à côté du roi : la menace est vue avant que la dame arrive', () => {
  // 1. e4 a6 2. Fc4 h6 : la dame blanche peut venir en f3 ou h5, puis mater en f7.
  const fen = 'rnbqkbnr/1pppppp1/p6p/8/2B1P3/8/PPPP1PPP/RNBQK1NR b KQkq - 0 3';
  const danger = first(fen, 'b');
  assert.equal(danger.type, 'aim');
  assert.equal(danger.last, 'f7');
  assert.deepEqual(
    danger.helpers.map(({ square }) => square),
    ['c4'],
  );
  assert.equal(arrowsOf(danger).length, 3);
  assert.match(
    describeDanger(danger).text,
    /^Sa dame peut venir en (f3|h5), puis mater en f7 avec l'aide de son fou\.$/,
  );
});

test('mat au prochain coup : il passe avant tout le reste', () => {
  const fen = 'rnbqkbnr/1pppppp1/p6p/8/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 1 3';
  const [danger, ...others] = dangersFor(fen, 'b');
  assert.equal(danger.type, 'mate');
  assert.deepEqual(others, []);
  assert.deepEqual(arrowsOf(danger), ['f3f7', 'c4f7']);
});

test('roi enfermé sur sa rangée', () => {
  const danger = first('3r2k1/5ppp/8/8/3P4/8/5PPP/6K1 w - - 0 1', 'w');
  assert.equal(danger.type, 'rank');
  assert.match(
    describeDanger(danger).text,
    /^Ton roi est enfermé : sa tour peut venir en ([a-f])8, puis mater en (?:\1)1\.$/,
  );
});

test('fourchette de cavalier, même en prenant un pion au passage', () => {
  const danger = first('r3k2r/ppp2ppp/8/3N4/8/8/PPP2PPP/4K3 b kq - 0 1', 'b');
  assert.equal(danger.type, 'fork');
  assert.equal(danger.first, 'c7');
  assert.match(describeDanger(danger).text, /Son cavalier peut venir en c7 et attaquer d'un coup/);
});

test('pièce sans défense attaquée, et rien à dire sur une pièce bien défendue', () => {
  const danger = first('4k3/8/8/8/3n4/8/8/3RK3 b - - 0 1', 'b');
  assert.equal(danger.type, 'take');
  assert.equal(describeDanger(danger).text, "Rien ne défend ton cavalier en d4, et sa tour l'attaque.");
  assert.deepEqual(dangersFor('4k3/8/8/4p3/3n4/8/8/3RK3 b - - 0 1', 'b'), []);
});

test('une seule pièce empêche le mat', () => {
  const guards = dangersFor('5rk1/5pp1/5n2/8/7Q/3B4/8/6K1 b - - 0 1', 'b').filter(
    ({ type }) => type === 'guard',
  );
  assert.deepEqual(
    guards.map(({ guard, last }) => [guard.square, last]),
    [['f6', 'h7']],
  );
});

test('deux pièces l’une derrière l’autre visent un pion que seul le roi défend', () => {
  const fen = (row) => `r1bq1rk1/ppp2ppp/${row}/3p4/3P4/2PB1N2/PPQ2PPP/R1B2RK1 b - - 0 1`;
  const danger = first(fen('2n5'), 'b');
  assert.equal(danger.type, 'siege');
  assert.equal(
    describeDanger(danger).text,
    'Son fou et sa dame visent ton pion en h7. Seul ton roi le défend.',
  );
  assert.deepEqual(arrowsOf(danger), ['d3h7', 'c2h7']);
  assert.deepEqual(dangersFor(fen('2n2n2'), 'b'), [], 'le cavalier défend h7');
});

test('au début de la partie, ou en échec, aucune alerte', () => {
  assert.deepEqual(dangersFor('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'w'), []);
  assert.deepEqual(dangersFor('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 'w'), []);
});
