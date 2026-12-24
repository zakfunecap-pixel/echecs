// Mini-jeux, personnages, niveau et paquets de thèmes : les règles, sans navigateur.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CHARACTERS, RULES, shuffledStart } from '../../src/chess/characters.js';
import { MAX_LEVEL, opponentMove, pickMove, tasteOf } from '../../src/chess/opponent.js';
import { EXTRA_THEMES, THEME_FAMILIES, THEMES } from '../../src/chess/problems.js';
import { levelOf } from '../../src/data/level.js';
import { hangingPieces } from '../../src/games/hanging.js';
import { LEGENDS } from '../../src/games/legendGames.js';
import { buildStage, guarded, reach, shortest } from '../../src/games/stars.js';
import { Chess } from '../../vendor/chess.js';

const squaresOf = (fen) =>
  hangingPieces(fen)
    .map(({ square }) => square)
    .sort();

test('pièces en prise : sans protection, ou attaquées par moins cher qu’elles', () => {
  assert.deepEqual(squaresOf('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1'), ['d5'], 'personne ne la protège');
  assert.deepEqual(squaresOf('4k3/8/4p3/3n4/8/8/8/3RK3 w - - 0 1'), [], 'le pion la protège');
  assert.deepEqual(squaresOf('4k3/8/4p3/3r4/2P5/8/8/4K3 w - - 0 1'), ['d5'], 'un pion attaque une tour');
  assert.deepEqual(squaresOf('4k3/8/8/3n4/8/8/8/3RK3 b - - 0 1'), ['d5'], 'quel que soit le trait');
  assert.equal(hangingPieces('4k3/8/8/8/8/8/8/4RK2 b - - 0 1'), null, 'roi en échec : position écartée');
});

test('chasse aux étoiles : chaque étape a une solution, sans case gardée, toujours la même', () => {
  for (let level = 1; level <= 60; level++) {
    const { piece, start, stars, enemies, path } = buildStage(level);
    const danger = guarded(enemies);
    const blocked = new Set(enemies.keys());
    path.slice(1).forEach((square, i) => {
      assert.ok(reach(piece, path[i], blocked).includes(square), `étape ${level}`);
      assert.ok(!danger.has(square), `étape ${level}`);
    });
    assert.ok(
      stars.every((star) => path.includes(star)),
      `étape ${level}`,
    );
    assert.equal(path[0], start);
    assert.deepEqual(buildStage(level).path, path);
  }
});

test('chasse aux étoiles : le chemin trouvé est le plus court', () => {
  // Une tour en a1 (56), une étoile en a8 (0), une autre en h8 (7).
  assert.deepEqual(shortest('r', 56, [0, 7], new Map()), [56, 0, 7]);
  assert.equal(shortest('b', 56, [0], new Map()), null, 'un fou ne change pas de couleur');
});

test('parties de légende : tous les coups sont permis, et il y a des coups à trouver', () => {
  assert.equal(new Set(LEGENDS.map(({ id }) => id)).size, LEGENDS.length);
  for (const { id, side, from, to = 99, moves } of LEGENDS) {
    const chess = new Chess();
    let asked = 0;
    for (const san of moves.split(' ')) {
      const number = Number(chess.fen().split(' ')[5]);
      if (chess.turn() === side && number >= from && number <= to) asked++;
      assert.equal(chess.move(san).san, san, `${id} : ${san}`);
    }
    assert.ok(asked >= 3, `${id} : ${asked} coups à trouver`);
  }
});

test('le niveau monte de plus en plus lentement, et le grade suit', () => {
  assert.equal(levelOf(0).level, 1);
  assert.equal(levelOf(99).left, 1);
  assert.equal(levelOf(100).level, 2);
  assert.equal(levelOf(300).level, 3);
  assert.equal(levelOf(0).grade.piece, 'p');
  assert.equal(levelOf(1_000_000).grade.piece, 'k');
  assert.equal(levelOf(1_000_000).next, null);
});

test('chaque sorte de partie démarre d’une position jouable', () => {
  for (const { start } of Object.values(RULES)) {
    if (!start) continue;
    for (const side of ['w', 'b']) assert.ok(new Chess(start(side)).moves().length > 5);
  }
  assert.doesNotMatch(RULES['sans-dame'].start('w').split(' ')[0], /q/, 'c’est l’ordinateur qui la perd');
  assert.doesNotMatch(RULES['sans-dame'].start('b').split(' ')[0], /Q/);
  for (let i = 0; i < 50; i++) {
    const [row] = shuffledStart().split('/');
    assert.equal([...row].sort().join(''), 'bbknnqrr');
    assert.equal((row.indexOf('b') + row.lastIndexOf('b')) % 2, 1, 'fous de couleurs opposées');
  }
});

test('chaque personnage joue à sa façon, sans donner la partie', async () => {
  const levels = Object.values(CHARACTERS).map(({ level }) => level);
  assert.deepEqual(
    levels,
    [...levels].sort((a, b) => a - b),
  );
  assert.ok(levels.every((level) => level >= 1 && level <= MAX_LEVEL));

  const fen = '4k3/8/8/3p4/4P3/8/8/R3K3 w - - 0 1';
  const taste = tasteOf('greedy', fen);
  assert.ok(taste('e4d5') > taste('e4e5'), 'le gourmand préfère prendre');
  assert.ok(tasteOf('attack', fen)('a1a8') > tasteOf('attack', fen)('a1b1'), 'l’attaquant aime l’échec');
  const equal = [
    { move: 'e4e5', cp: 30 },
    { move: 'e4d5', cp: 25 },
  ];
  assert.equal(pickMove(equal, 0.3, 0.5, taste), 'e4d5');
  const costly = [
    { move: 'e4e5', cp: 300 },
    { move: 'e4d5', cp: -900 },
  ];
  assert.equal(pickMove(costly, 0.3, 0.5, taste), 'e4e5', 'le goût ne vaut pas une grosse faute');

  // Roi en échec : le style ne sait pas regarder toutes les positions, le coup sort quand même.
  const search = async () => [{ move: 'e1d1', cp: 0 }];
  for (const { level, style } of Object.values(CHARACTERS))
    assert.equal(await opponentMove('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', level, { search, style }), 'e1d1');
});

test('les paquets de thèmes sont complets, rangés du plus facile au plus dur, et jouables', () => {
  const folder = new URL('../../data/problemes/theme/', import.meta.url);
  const files = readdirSync(folder).map((name) => name.replace('.json', ''));
  assert.deepEqual(files.sort(), Object.keys(EXTRA_THEMES).sort());
  for (const theme of files) {
    const rows = JSON.parse(readFileSync(new URL(`${theme}.json`, folder), 'utf8'));
    assert.ok(rows.length >= 100, `${theme} : ${rows.length}`);
    assert.equal(new Set(rows.map(([id]) => id)).size, rows.length);
    rows.forEach((row, i) => i && assert.ok(row[3] >= rows[i - 1][3], `${theme} : ordre`));
    for (const [, fen, moves, , themes] of [rows[0], rows.at(-1)]) {
      assert.ok(themes.split(' ').includes(theme), theme);
      const chess = new Chess(fen);
      for (const uci of moves.split(' '))
        chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    }
  }
});

test('chaque thème est rangé une fois et une seule dans le menu', () => {
  const listed = THEME_FAMILIES.flatMap(({ themes }) => themes);
  assert.equal(new Set(listed).size, listed.length);
  const all = [...Object.keys(THEMES), ...Object.keys(EXTRA_THEMES)]; // les ouvertures ont leur propre liste
  assert.deepEqual([...listed].sort(), all.sort());
});
