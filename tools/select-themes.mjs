// Prépare data/problemes/theme/ : un paquet par thème rare, à partir de la même base que select-problems.mjs.
//
//   zstd -dc lichess_db_puzzle.csv.zst | node tools/select-themes.mjs [problèmes par thème]
//
// Chaque paquet couvre toutes les difficultés, avec plus de problèmes là où se trouvent la plupart des joueurs.
// Les problèmes déjà présents dans les paquets par tranche sont écartés.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { EXTRA_THEMES, FIRST_BAND, LAST_BAND, THEMES } from '../src/chess/problems.js';

const PROBLEMS = fileURLToPath(new URL('../data/problemes/', import.meta.url));
const FOLDER = `${PROBLEMS}theme/`;
const SIZE = +process.argv[2] || 1000;
const KEPT = 6; // problèmes gardés en mémoire pour un retenu

const known = new Set([...Object.keys(THEMES), ...Object.keys(EXTRA_THEMES)]);
const taken = new Set();
for (const band of readdirSync(PROBLEMS)) {
  if (!/^\d+$/.test(band)) continue;
  for (const file of readdirSync(`${PROBLEMS}${band}`))
    for (const [id] of JSON.parse(readFileSync(`${PROBLEMS}${band}/${file}`, 'utf8'))) taken.add(id);
}

const bands = (LAST_BAND - FIRST_BAND) / 100 + 1;
/** Part de chaque tranche : le double entre 700 et 1500. */
const shareOf = (band) => (band >= 700 && band < 1500 ? 2 : 1);
const totalShare = Array.from({ length: bands }, (_, i) => shareOf(FIRST_BAND + i * 100)).reduce(
  (a, b) => a + b,
);

const found = new Map(Object.keys(EXTRA_THEMES).map((theme) => [theme, new Map()]));
for await (const line of createInterface({ input: process.stdin })) {
  const [id, fen, moves, rating, deviation, popularity, plays, tags] = line.split(',');
  const band = Math.floor(rating / 100) * 100;
  if (!(band >= FIRST_BAND && band <= LAST_BAND) || taken.has(id)) continue;
  if (+deviation > 95 || +popularity < 80 || +plays < 100) continue;
  const kept = tags.split(' ').filter((theme) => known.has(theme));
  for (const theme of kept) {
    const list = found.get(theme);
    if (!list) continue;
    if (!list.has(band)) list.set(band, []);
    const rows = list.get(band);
    rows.push({ popularity: +popularity, row: [id, fen, moves, +rating, kept.join(' ')] });
    if (rows.length > 2 * KEPT * SIZE) {
      rows.sort((a, b) => b.popularity - a.popularity);
      rows.length = KEPT * SIZE;
    }
  }
}

rmSync(FOLDER, { recursive: true, force: true });
mkdirSync(FOLDER, { recursive: true });
const used = new Set();
// Les thèmes les plus rares se servent en premier : aucun problème ne se trouve dans deux paquets.
const sizeOf = (list) => [...list.values()].reduce((sum, rows) => sum + rows.length, 0);
for (const [theme, list] of [...found].sort((a, b) => sizeOf(a[1]) - sizeOf(b[1]))) {
  const chosen = [];
  const spare = [];
  for (const [band, rows] of list) {
    const free = rows.filter(({ row }) => !used.has(row[0])).sort((a, b) => b.popularity - a.popularity);
    const count = Math.ceil((SIZE * shareOf(band)) / totalShare);
    chosen.push(...free.slice(0, count));
    spare.push(...free.slice(count));
  }
  spare.sort((a, b) => b.popularity - a.popularity);
  chosen.push(...spare.slice(0, Math.max(0, SIZE - chosen.length)));
  const rows = chosen.map(({ row }) => row).sort((a, b) => a[3] - b[3]);
  for (const [id] of rows) used.add(id);
  writeFileSync(`${FOLDER}${theme}.json`, `[\n${rows.map((row) => JSON.stringify(row)).join(',\n')}\n]\n`);
  console.log(`${theme} : ${rows.length} problèmes`);
}
console.log(`${used.size} problèmes en tout`);
