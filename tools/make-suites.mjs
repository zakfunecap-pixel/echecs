// Prolonge chaque variante d'ouverture et chaque exemple de leçon avec les meilleurs coups de Stockfish.
//
//   node tools/make-suites.mjs
//
// À relancer quand une variante change. Écrit data/suites.json : { position finale : « coup coup … » }.
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';
import { fromUci } from '../src/chess/analysis.js';
import { linesOf, OPENINGS, parseLine, positionKey } from '../src/chess/openings.js';
import { LESSONS } from '../src/chess/themes.js';
import { startEngine } from './uci.mjs';

const OUTPUT = 'data/suites.json';
const PLIES = 12; // six coups de chaque camp
const WORKERS = 3;

const lines = [
  ...Object.keys(OPENINGS).flatMap((id) => linesOf(id).map((line) => line.moves)),
  ...Object.values(LESSONS)
    .filter((lesson) => lesson.demo)
    .map(({ demo }) => parseLine(demo.moves, demo.fen)),
];
const ends = new Map(lines.map((moves) => [positionKey(moves.at(-1).after), moves.at(-1).after]));

const read = () => {
  try {
    return JSON.parse(readFileSync(OUTPUT, 'utf8'));
  } catch {
    return {};
  }
};
// Les suites déjà calculées sont gardées : seules les variantes nouvelles ou modifiées prennent du temps.
const known = read();
const suites = {};
const todo = [...ends].filter(([key]) => !(suites[key] = known[key]));

async function work() {
  const engine = startEngine();
  for (let next = todo.pop(); next; next = todo.pop()) {
    const [key, fen] = next;
    const chess = new Chess(fen);
    const moves = [];
    while (moves.length < PLIES && !chess.isGameOver()) {
      const [best] = await engine.search(chess.fen(), { depth: 18, movetime: 3000 });
      // Deux coups à la fois : la fin des suites du moteur est moins sûre que leur début.
      for (const uci of best.pv.slice(0, 2)) {
        chess.move(fromUci(uci));
        moves.push(uci);
      }
    }
    suites[key] = moves.join(' ');
  }
  engine.stop();
}

await Promise.all(Array.from({ length: WORKERS }, work));
const text = Object.entries(suites)
  .filter(([, moves]) => moves)
  .map((entry) => entry.map((value) => JSON.stringify(value)).join(': '));
writeFileSync(OUTPUT, `{\n${text.join(',\n')}\n}\n`);
console.log(`${text.length} suites.`);
