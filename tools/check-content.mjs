// Vérifie avec Stockfish les variantes d'ouverture ou les exemples de leçon.
//
//   npm run check:openings [identifiant]
//   npm run check:lessons [identifiant]
//
// Signale les coups conseillés qui perdent plus de 0,4 pion par rapport au meilleur coup.
import { linesOf, OPENINGS, parseLine } from '../src/chess/openings.js';
import { LESSONS } from '../src/chess/themes.js';
import { startEngine } from './uci.mjs';

const LIMIT = 40;
const [kind, only] = process.argv.slice(2);
const lines =
  kind === 'lessons'
    ? Object.entries(LESSONS)
        .filter(([, lesson]) => lesson.demo)
        .map(([id, { demo }]) => ({ id, moves: parseLine(demo.moves, demo.fen) }))
    : Object.keys(OPENINGS).flatMap((id) =>
        linesOf(id).map((line) => ({ ...line, side: OPENINGS[id].side })),
      );

const engine = startEngine();
const evaluations = new Map();
async function evaluate(fen) {
  if (!evaluations.has(fen))
    evaluations.set(fen, (await engine.search(fen, { depth: 17, movetime: 700 }))[0]);
  return evaluations.get(fen);
}

let problems = 0;
for (const { id, moves, side = moves[0].color } of lines) {
  if (only && !id.startsWith(only)) continue;
  for (const move of moves) {
    if (move.color !== side || move.san.endsWith('#')) continue;
    const before = await evaluate(move.before);
    const after = await evaluate(move.after);
    if (move.lan === before.pv[0]) continue;
    if (Math.min(before.value, 1000) + Math.max(after.value, -1000) > LIMIT) {
      problems++;
      console.log(`${id} : ${move.n}. ${move.san} perd ${before.value + after.value}, mieux ${before.pv[0]}`);
    }
  }
}
engine.stop();
console.log(problems ? `${problems} coups à revoir.` : 'Tous les coups conseillés sont bons.');
