// Prépare data/problemes/ à partir de la base publique de Lichess (CC0, https://database.lichess.org/).
//
//   curl -O https://database.lichess.org/lichess_db_puzzle.csv.zst
//   zstd -dc lichess_db_puzzle.csv.zst | node tools/select-problems.mjs [paquets]
//
// `paquets` : nombre maximal de paquets de 1000 problèmes par tranche de 100 points. On garde les problèmes
// les mieux notés par les joueurs, à la difficulté bien établie, en mélangeant les thèmes.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { FIRST_BAND, LAST_BAND, OPENING_THEMES, THEMES } from '../src/chess/problems.js';

const FOLDER = fileURLToPath(new URL('../data/problemes/', import.meta.url));
const PACK = 1000;
const SHARE = 0.045;
const maximum = +process.argv[2] || 20;
const known = new Set(Object.keys(THEMES));
const bands = new Map();

for await (const line of createInterface({
  input: process.stdin,
})) {
  const [id, fen, moves, rating, deviation, popularity, plays, themes, , openings = ''] = line.split(',');
  const band = Math.floor(rating / 100) * 100;
  if (!(band >= FIRST_BAND && band <= LAST_BAND)) continue;
  if (+deviation > 95 || +popularity < 80 || +plays < 100) continue;
  const kept = themes.split(' ').filter((theme) => known.has(theme));
  if (!kept.length) continue;
  const side = fen.split(' ')[1] === 'w' ? 'b' : 'w'; // le premier coup est celui de l'adversaire
  for (const [key, opening] of Object.entries(OPENING_THEMES)) {
    if (opening.side === side && openings.includes(opening.tag)) kept.push(key);
  }
  if (!bands.has(band)) bands.set(band, []);
  // Rang au hasard mais stable, tiré de l'identifiant : relancer l'outil redonne les mêmes paquets.
  const rank = [...id].reduce((hash, char) => (hash * 33 + char.charCodeAt(0)) >>> 0, 5381);
  bands.get(band).push({
    rank: (Math.imul(rank, 2654435761) >>> 0) / 2 ** 32 - popularity / 100,
    themes: kept,
    row: [id, fen, moves, +rating, kept.join(' ')],
  });
}

/** D'abord `SHARE` de la place pour chaque thème et chaque ouverture, puis les mieux notés. */
function choose(list, size) {
  list.sort((a, b) => a.rank - b.rank);
  const chosen = new Set();
  for (const theme of [...Object.keys(OPENING_THEMES), ...Object.keys(THEMES)]) {
    const fits = list.filter((item) => item.themes.includes(theme));
    for (const item of fits.slice(0, size * SHARE)) chosen.add(item);
  }
  for (const item of list) {
    if (chosen.size >= size) break;
    chosen.add(item);
  }
  return [...chosen].slice(0, size).sort((a, b) => a.rank - b.rank);
}

rmSync(FOLDER, { recursive: true, force: true });
const index = {};
for (const [band, list] of [...bands].sort((a, b) => a[0] - b[0])) {
  const count = Math.min(maximum, Math.ceil(list.length / PACK));
  const best = choose(list, count * PACK);
  mkdirSync(`${FOLDER}${band}`, { recursive: true });
  // Un problème sur `count` dans chaque paquet : ils ont tous la même qualité.
  for (let i = 0; i < count; i++) {
    const rows = best.filter((_, k) => k % count === i).map(({ row }) => JSON.stringify(row));
    writeFileSync(`${FOLDER}${band}/${i}.json`, `[\n${rows.join(',\n')}\n]\n`);
  }
  index[band] = count;
  console.log(`${band} : ${best.length} problèmes sur ${list.length} possibles`);
}
writeFileSync(`${FOLDER}index.json`, `${JSON.stringify(index)}\n`);
