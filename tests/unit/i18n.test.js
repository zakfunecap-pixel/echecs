// Les deux langues : rien ne manque en arabe, rien n'y traîne, et les nombres s'accordent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fill } from '../../src/i18n.js';
import words, { COUNTED } from '../../src/i18n/ar.js';
import { allKeys } from '../../tools/i18n.mjs';

const keys = allKeys();
const holes = (text) => new Set([...text.matchAll(/\{(\d)/g)].map(([, i]) => i));

test('chaque texte français a sa traduction arabe, et aucune ne sert à rien', () => {
  assert.ok(keys.length > 1400);
  assert.deepEqual(
    keys.filter((key) => !words[key]?.trim()),
    [],
  );
  const used = new Set(keys);
  assert.deepEqual(
    Object.keys(words).filter((key) => !used.has(key)),
    [],
  );
});

test('une traduction ne perd et n’invente aucune valeur', () => {
  for (const [key, text] of Object.entries(words)) {
    for (const hole of holes(text)) assert.ok(holes(key).has(hole), `{${hole}} n'existe pas dans « ${key} »`);
    // Collé à un mot, le trou est une terminaison française : « partie{1} ». L'arabe accorde autrement.
    const values = holes(
      key.replace(/(?<=\p{L})\{\d\}/gu, '').replace(/ \{2\} dans la phase|\{1\} analysée/, ''),
    );
    for (const hole of values)
      assert.ok(holes(text).has(hole), `{${hole}} manque dans la traduction de « ${key} »`);
    for (const [, noun] of text.matchAll(/\{\d ([^}]+)\}/g))
      assert.ok(COUNTED[noun], `${noun} : pluriel inconnu`);
    // Les espaces du bord collent deux phrases ensemble.
    assert.equal(text.startsWith(' '), key.startsWith(' '), key);
    assert.equal(text.endsWith(' '), key.endsWith(' '), key);
  }
});

test('il ne reste pas de français dans les textes arabes', () => {
  const allowed =
    /chess\.com|Stockfish|GPLv3|Cburnett|CC BY-SA|CC0|PGN|Lichess|Nunito|OFL|Safari|iPhone|…?[RDTFC][a-h][1-8]\+?/g;
  for (const text of Object.values(words))
    assert.doesNotMatch(text.replace(allowed, '').replace(/…?dxc4/, ''), /[a-zà-ÿ]{2,}/i, text);
});

test('l’arabe accorde les noms comptés', () => {
  const games = (count) => fill('{0 مباريات}', [count], COUNTED);
  assert.deepEqual([1, 2, 3, 10, 11, 100, 103].map(games), [
    'مباراة واحدة',
    'مباراتين',
    '3 مباريات',
    '10 مباريات',
    '11 مباراة',
    '100 مباراة',
    '103 مباريات',
  ]);
});
