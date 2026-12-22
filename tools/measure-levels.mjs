// Mesure la force des niveaux de l'ordinateur (src/chess/opponent.js).
//
//   node tools/measure-levels.mjs humains parties.json [positions] [niveaux, ex. 3,4]
//     Fait jouer chaque niveau dans des positions de vraies parties (réponse de l'API chess.com), et compare
//     ses pertes à celles du joueur qui avait cette position. Ne rien enregistrer dans le dépôt.
//   node tools/measure-levels.mjs duels 5 6 [parties]
//     Fait s'affronter deux niveaux. Affiche le score du second et l'écart Elo correspondant.
import { readFileSync } from 'node:fs';
import { Chess } from '../vendor/chess.js';
import { chancesFor, fromUci, parseGame, plies } from '../src/chess/analysis.js';
import { MAX_LEVEL, opponentMove } from '../src/chess/opponent.js';
import { USERNAME } from '../src/config.js';
import { startEngine } from './uci.mjs';

const engine = startEngine();
const search = async (fen, options) =>
  (await engine.search(fen, options)).map(({ pv, cp, mate }) => ({ move: pv[0], cp, mate }));

/** Chances du camp `side` dans une position. */
async function chances(fen, side) {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return chess.turn() === side ? 0 : 100;
  if (chess.isGameOver()) return 50;
  const [{ cp, mate }] = await search(fen, { depth: 11, movetime: 300, lines: 1 });
  const sign = chess.turn() === 'w' ? 1 : -1;
  return chancesFor(mate == null ? { cp: cp * sign } : { mate: mate * sign }, side);
}

async function compareWithHumans(file, wanted = 200, levels) {
  const games = JSON.parse(readFileSync(file)).games.map((game) => parseGame(game.pgn, USERNAME));
  const positions = games
    .filter((game) => game && /blitz/i.test(game.tc))
    .flatMap((game) => plies(game).filter((move) => move.color !== game.side && move.n > 5))
    .filter((_, i, all) => i % Math.ceil(all.length / wanted) === 0);
  const report = (name, losses) => {
    const mean = losses.reduce((sum, loss) => sum + loss, 0) / losses.length;
    const share = (limit) => (100 * losses.filter((loss) => loss >= limit).length) / losses.length;
    console.log(
      `${name} : ${mean.toFixed(1)} points perdus par coup, ${share(10).toFixed(1)} % de fautes, ${share(20).toFixed(1)} % de gaffes`,
    );
  };
  const before = [];
  const human = [];
  for (const move of positions) {
    const start = await chances(move.before, move.color);
    before.push(start);
    human.push(Math.max(0, start - (await chances(move.after, move.color))));
  }
  report(`Joueurs (${positions.length} positions)`, human);
  for (const level of levels) {
    const losses = [];
    for (const [i, move] of positions.entries()) {
      const chess = new Chess(move.before);
      chess.move(fromUci(await opponentMove(move.before, level, { search })));
      losses.push(Math.max(0, before[i] - (await chances(chess.fen(), move.color))));
    }
    report(`Niveau ${level}`, losses);
  }
}

async function duel(first, second, count = 20) {
  let points = 0;
  for (let i = 0; i < count; i++) {
    const chess = new Chess();
    const secondSide = i % 2 ? 'w' : 'b';
    while (!chess.isGameOver() && chess.moveNumber() < 120) {
      const level = chess.turn() === secondSide ? second : first;
      chess.move(fromUci(await opponentMove(chess.fen(), level, { search })));
    }
    if (chess.isCheckmate()) points += chess.turn() === secondSide ? 0 : 1;
    else points += 0.5;
  }
  const score = Math.min(0.99, Math.max(0.01, points / count));
  console.log(
    `${second} contre ${first} : ${points} sur ${count}, soit environ ${Math.round(-400 * Math.log10(1 / score - 1))} Elo d'écart`,
  );
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'humains') {
  const all = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);
  await compareWithHumans(args[0], +args[1] || undefined, args[2] ? args[2].split(',').map(Number) : all);
} else await duel(+args[0], +args[1], +args[2] || undefined);
engine.stop();
