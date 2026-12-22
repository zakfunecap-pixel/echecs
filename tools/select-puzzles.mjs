// Réunit les exercices produits par make-puzzles.mjs dans data/exercices.json.
//
//   node tools/select-puzzles.mjs fichier1.json fichier2.json …
//
// Garde au plus 40 exercices par thème, répartis du plus facile au plus difficile.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const PER_THEME = 40;
const all = process.argv.slice(2).flatMap((file) => JSON.parse(readFileSync(file, 'utf8')));

const byTheme = Map.groupBy(all, (puzzle) => puzzle.theme);
const selected = [];
for (const [theme, list] of [...byTheme].sort()) {
  const sorted = [...new Map(list.map((puzzle) => [puzzle.fen, puzzle])).values()].sort(
    (a, b) => a.level - b.level,
  );
  const step = Math.max(1, sorted.length / PER_THEME);
  for (let i = 0; i < sorted.length; i += step) {
    const { fen, line } = sorted[Math.floor(i)];
    const id = createHash('sha256').update(fen).digest('hex').slice(0, 10);
    selected.push({ id, theme, fen, line });
  }
  console.log(theme, Math.min(sorted.length, PER_THEME), 'sur', sorted.length);
}
writeFileSync(
  'data/exercices.json',
  `[\n${selected.map((puzzle) => JSON.stringify(puzzle)).join(',\n')}\n]\n`,
);
