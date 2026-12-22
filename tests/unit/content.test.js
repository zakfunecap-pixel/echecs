// Contenu écrit à la main : chaque coup doit être légal et chaque renvoi doit exister.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fromUci, playLine } from '../../src/chess/analysis.js';
import { ADVICE, GROUP_HELP, GROUP_NAME } from '../../src/chess/mistakes.js';
import { linesOf, OPENINGS, parseLine, positionKey } from '../../src/chess/openings.js';
import { LESSONS, PROMPTS } from '../../src/chess/themes.js';
import { Chess } from '../../vendor/chess.js';
import { readable, spoken } from '../../src/chess/words.js';

test('chaque variante est légale, expliquée, et finit par un coup de l’utilisateur', () => {
  for (const [id, { side }] of Object.entries(OPENINGS)) {
    for (const line of linesOf(id)) {
      const mine = line.moves.filter((move) => move.color === side);
      assert.ok(
        mine.every((move) => move.note),
        `${line.id} : un coup sans explication`,
      );
      assert.equal(line.moves.at(-1).color, side, line.id);
    }
  }
});

test('les conseils renvoient à des ouvertures du bon camp', () => {
  for (const { white, black } of Object.values(ADVICE)) {
    assert.equal(OPENINGS[white].side, 'w');
    assert.equal(OPENINGS[black].side, 'b');
  }
  assert.deepEqual(Object.keys(GROUP_HELP).sort(), Object.keys(GROUP_NAME).sort());
});

test('les leçons sont complètes et leurs positions valides', () => {
  for (const [id, lesson] of Object.entries(LESSONS)) {
    assert.ok(GROUP_NAME[lesson.group], id);
    assert.ok(lesson.puzzles || lesson.play, `${id} : rien à faire`);
    lesson.puzzles?.forEach((theme) => assert.ok(PROMPTS[theme], theme));
    if (lesson.demo) parseLine(lesson.demo.moves, lesson.demo.fen);
    if (lesson.play) assert.equal(new Chess(lesson.play.fen).turn(), lesson.play.side, id);
  }
});

test('les exercices sont légaux, uniques, et chaque thème en a', () => {
  const puzzles = JSON.parse(readFileSync(new URL('../../data/exercices.json', import.meta.url), 'utf8'));
  assert.equal(new Set(puzzles.map((puzzle) => puzzle.id)).size, puzzles.length);
  for (const { id, fen, line, theme } of puzzles) {
    assert.ok(PROMPTS[theme], theme);
    assert.ok(new Chess(fen).move(fromUci(line[0])), id);
    if (theme === 'mat-en-1') assert.ok(playLine(fen, line)[0].san.endsWith('#'), id);
  }
  const themes = new Set(puzzles.map((puzzle) => puzzle.theme));
  for (const theme of Object.values(LESSONS).flatMap((lesson) => lesson.puzzles || [])) {
    assert.ok(themes.has(theme), `aucun exercice pour ${theme}`);
  }
});

test('chaque variante a une suite légale (sinon : node tools/make-suites.mjs)', () => {
  const suites = JSON.parse(readFileSync(new URL('../../data/suites.json', import.meta.url), 'utf8'));
  for (const line of Object.keys(OPENINGS).flatMap(linesOf)) {
    const { after } = line.moves.at(-1);
    const moves = suites[positionKey(after)]?.split(' ');
    assert.ok(moves?.length >= 10, line.id);
    assert.equal(playLine(after, moves, 40).length, moves.length, line.id);
  }
});

test('dit les coups en toutes lettres', () => {
  const said = ['Rxd4+', 'Nbd2', 'exd5', 'e4', 'e8=Q+', 'O-O-O', 'Qxf7#'].map(spoken);
  assert.deepEqual(said, [
    'tour prend d4',
    'cavalier d2',
    'pion prend d5',
    'pion e4',
    'pion e8 et devient dame',
    'grand roque',
    'dame prend f7 mat',
  ]);
  assert.equal(
    readable('Contre 1…Cf6, puis …dxc4 et 2. e3'),
    'Contre cavalier f6, puis pion prend c4 et pion e3',
  );
  assert.equal(readable('Tu attaques d5 avec le pion c.'), 'Tu attaques d5 avec le pion c.');
});

test('aucun texte d’ouverture ne garde la notation', () => {
  const notation = /(?<![\p{L}])[RDTFC]x?[a-h][1-8]|…[a-h]|[a-h]x[a-h]/u;
  for (const [id, { name, idea, plan }] of Object.entries(OPENINGS)) {
    const notes = linesOf(id).flatMap((line) => [line.name, ...line.moves.map((move) => move.note)]);
    for (const text of [name, idea, plan, ...notes]) assert.doesNotMatch(text, notation);
  }
});
