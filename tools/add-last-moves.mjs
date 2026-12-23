// Ajoute à chaque exercice de data/exercices.json le coup adverse qui mène à la position (`last`).
//
//   node tools/add-last-moves.mjs
//
// Les positions sont inventées : le coup d'avant l'est aussi. On remet une pièce adverse sur une case
// d'où elle pouvait venir, et on préfère le coup qui crée ce que l'exercice demande de voir : la menace,
// la pièce laissée sans défense, le mat devenu possible.
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess, SQUARES } from '../vendor/chess.js';
import { PIECE_VALUE } from '../src/chess/analysis.js';
import { isInDanger, mateThreat, piecesOf } from '../src/chess/lines.js';

const FILE = 'data/exercices.json';
const other = (color) => (color === 'w' ? 'b' : 'w');
const boardOf = (fen) => fen.split(' ')[0];

/** Coups adverses, sans prise, qui mènent exactement à cette position. */
function lastMoves(fen) {
  const side = fen.split(' ')[1];
  const rival = other(side);
  const found = [];
  for (const { square: to, type } of piecesOf(new Chess(fen), rival)) {
    for (const from of SQUARES) {
      const chess = new Chess(fen);
      if (chess.get(from) || (type === 'p' && /[18]/.test(from[1]))) continue;
      const piece = chess.remove(to);
      chess.put(piece, from);
      const fields = chess.fen().split(' ');
      const number = Math.max(1, +fields[5] - (rival === 'b' ? 1 : 0));
      try {
        // Droits au roque du camp adverse : inconnus si son roi vient de bouger, donc laissés tels quels.
        const before = new Chess(`${fields[0]} ${rival} ${fields[2]} - 0 ${number}`);
        if (before.isAttacked(piecesOf(before, side).find((p) => p.type === 'k').square, rival)) continue;
        const move = before.move({ from, to });
        if (move.captured || move.promotion || boardOf(move.after) !== boardOf(fen)) continue;
        found.push(move);
      } catch {
        // coup ou position impossible
      }
    }
  }
  return found;
}

/** Valeur des pièces de `color` en danger. */
const dangerOf = (fen, color) => {
  const chess = new Chess(fen);
  return piecesOf(chess, color)
    .filter((piece) => PIECE_VALUE[piece.type] >= 3 && isInDanger(chess, piece))
    .reduce((sum, piece) => sum + PIECE_VALUE[piece.type], 0);
};

const RANK = { w: 1, b: -1 };

/** Plus la note est haute, plus le coup explique la position. */
function interest(move, { theme, line }) {
  const rival = move.color;
  const side = other(rival);
  let score = 0;
  if (theme === 'piece-en-danger') score += dangerOf(move.after, side) - dangerOf(move.before, side);
  else if (theme === 'parer-mat') {
    const isNew =
      mateThreat(new Chess(move.after), rival) &&
      !new Chess(move.before).moves().some((san) => san.endsWith('#'));
    score += isNew ? 10 : 0;
  } else {
    score += dangerOf(move.after, rival) - dangerOf(move.before, rival);
    // La solution n'était pas possible avant ce coup : c'est lui qui la permet.
    const fields = move.before.split(' ');
    fields[1] = side;
    try {
      const [from, to] = [line[0].slice(0, 2), line[0].slice(2, 4)];
      const same = new Chess(fields.join(' '))
        .moves({ verbose: true })
        .find((m) => m.from === from && m.to === to);
      if (!same || (theme.startsWith('mat-en-1') && !same.san.endsWith('#'))) score += 4;
    } catch {
      score += 4;
    }
  }
  if (move.piece !== 'k') score += 1;
  if ((move.to[1] - move.from[1]) * RANK[rival] > 0) score += 1; // on avance plus souvent qu'on ne recule
  if (/[nbrq]/.test(move.piece)) score += 0.5;
  // Une pièce qui était en prise sans que l'autre camp l'ait vue rend la partie moins crédible.
  score -= 0.3 * dangerOf(move.before, side);
  return score;
}

const puzzles = JSON.parse(readFileSync(FILE, 'utf8'));
let missing = 0;
for (const puzzle of puzzles) {
  const best = lastMoves(puzzle.fen)
    .map((move) => ({ move, score: interest(move, puzzle) }))
    .sort((a, b) => b.score - a.score)[0];
  if (best) puzzle.last = [best.move.before, best.move.lan];
  else missing++;
}
writeFileSync(FILE, `[\n${puzzles.map((puzzle) => JSON.stringify(puzzle)).join(',\n')}\n]\n`);
console.log(`${puzzles.length} exercices, ${missing} sans coup d'avant`);
