// Note chaque coup adverse des variantes d'ouverture, et cherche ce qu'il pouvait jouer d'autre.
//
//   node tools/rate-replies.mjs
//
// À relancer quand une variante change. Écrit data/repliques.json :
//   { « <position> <coup> » : [chances perdues par ce coup, [[autre bon coup, chances perdues], …], suite qui le punit] }
// Les chances vont de 0 à 100, du point de vue de l'adversaire.
import { readFileSync, writeFileSync } from 'node:fs';
import { whiteChances } from '../src/chess/analysis.js';
import { linesOf, OPENINGS, positionKey } from '../src/chess/openings.js';
import { startEngine } from './uci.mjs';

const OUTPUT = 'data/repliques.json';
const WORKERS = 3;
const SEARCH = { depth: 18, movetime: 4000 };
const SHOWN = 3; // autres coups gardés
const CLOSE = 8; // un autre coup n'est montré que s'il perd moins de chances que ça

const moves = new Map();
for (const id of Object.keys(OPENINGS)) {
  for (const line of linesOf(id)) {
    for (const move of line.moves) {
      if (move.color !== OPENINGS[id].side) moves.set(`${positionKey(move.before)} ${move.lan}`, move);
    }
  }
}

const read = () => {
  try {
    return JSON.parse(readFileSync(OUTPUT, 'utf8'));
  } catch {
    return {};
  }
};
const known = read();
const rated = {};
const todo = [...moves].filter(([key]) => !(rated[key] = known[key]));

const chances = ({ cp, mate }) => whiteChances({ cp, mate });
const round = (value) => Math.round(value * 10) / 10;

async function work() {
  const engine = startEngine();
  for (let next = todo.pop(); next; next = todo.pop()) {
    const [key, move] = next;
    const found = await engine.search(move.before, { ...SEARCH, lines: SHOWN + 1 });
    const best = chances(found[0]);
    const [after] = await engine.search(move.after, SEARCH);
    const same = found.find(({ pv }) => pv[0] === move.lan);
    const drop = Math.max(0, best - (same ? chances(same) : 100 - chances(after)));
    const others = found
      .filter(({ pv }) => pv[0] !== move.lan)
      .map((line) => [line.pv[0], round(best - chances(line))])
      .filter(([, loss]) => loss < CLOSE)
      .slice(0, SHOWN);
    rated[key] = [round(drop), others, after.pv.slice(0, 6).join(' ')];
    if (todo.length % 20 === 0) console.log(`encore ${todo.length}`);
  }
  engine.stop();
}

console.log(`${todo.length} coups à noter sur ${moves.size}`);
await Promise.all(Array.from({ length: WORKERS }, work));
const text = Object.entries(rated).map((entry) => entry.map((value) => JSON.stringify(value)).join(':'));
writeFileSync(OUTPUT, `{\n${text.join(',\n')}\n}\n`);
