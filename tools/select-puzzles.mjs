// Réunit les exercices produits par make-puzzles.mjs dans data/exercices.json.
//
//   node tools/select-puzzles.mjs fichier1.json fichier2.json …
//
// Garde au plus 100 exercices par thème, du plus facile au plus difficile. Les exercices déjà en ligne
// sont gardés, pour ne pas perdre les révisions en cours.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const OUTPUT = 'data/exercices.json';
const PER_THEME = 100;
const idOf = (fen) => createHash('sha256').update(fen).digest('hex').slice(0, 10);

const published = JSON.parse(readFileSync(OUTPUT, 'utf8'));
const kept = new Set(published.map((puzzle) => puzzle.id));
// Sans niveau connu, un exercice déjà en ligne garde sa place : on lui donne son rang dans son thème.
const all = new Map(
  published.map((puzzle) => {
    const group = published.filter(({ theme }) => theme === puzzle.theme);
    return [puzzle.id, { ...puzzle, level: 20 + (70 * group.indexOf(puzzle)) / group.length }];
  }),
);
for (const file of process.argv.slice(2)) {
  for (const puzzle of JSON.parse(readFileSync(file, 'utf8'))) all.set(idOf(puzzle.fen), puzzle);
}

const selected = [];
for (const [theme, list] of [...Map.groupBy(all, ([, puzzle]) => puzzle.theme)].sort()) {
  const fresh = list.filter(([id]) => !kept.has(id)).sort(([, a], [, b]) => a.level - b.level);
  const old = list.filter(([id]) => kept.has(id));
  const room = Math.max(0, PER_THEME - old.length);
  const step = Math.max(1, fresh.length / (room || 1));
  const added = Array.from({ length: Math.min(room, fresh.length) }, (_, i) => fresh[Math.floor(i * step)]);
  const group = [...old, ...added].sort(([, a], [, b]) => a.level - b.level);
  selected.push(...group.map(([id, { fen, line }]) => ({ id, theme, fen, line })));
  console.log(theme, group.length, 'sur', list.length);
}
writeFileSync(OUTPUT, `[\n${selected.map((puzzle) => JSON.stringify(puzzle)).join(',\n')}\n]\n`);
