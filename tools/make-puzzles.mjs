// Fabrique des exercices de tactique : Stockfish joue contre lui-même en faisant exprès des erreurs, et
// on garde les positions où un seul coup gagne, classées par thème.
//
//   node tools/make-puzzles.mjs <secondes> <fichier de sortie> [graine] [rares]
//
// Avec « rares », on ne cherche que les fourchettes, clouages, enfilades et attaques à la découverte : on
// déplace une pièce au hasard dans les positions jouées, et on ne garde que celles où le motif apparaît.
//
// Aucune partie réelle n'est utilisée : les positions sont inventées par le programme.
import { writeFileSync } from 'node:fs';
import { Chess, SQUARES } from '../vendor/chess.js';
import { fromUci, lastingGain, PIECE_VALUE, playLine } from '../src/chess/analysis.js';
import { isInDanger, mateThreat, piecesOf } from '../src/chess/lines.js';
import { pickMove } from '../src/chess/opponent.js';
import { startEngine } from './uci.mjs';

const [seconds = 60, output = 'puzzles.json', seed = 1, mode = ''] = process.argv.slice(2);
const end = Date.now() + seconds * 1000;
const engine = startEngine();

let state = Number(seed) * 7919;
const random = () => (state = (state * 16807) % 2147483647) / 2147483647;

const other = (color) => (color === 'w' ? 'b' : 'w');
const valueAt = (chess, square) => PIECE_VALUE[chess.get(square)?.type] || 0;

/** Première et deuxième pièces rencontrées depuis une case, dans chaque direction de la pièce. */
function rays(chess, square) {
  const { type } = chess.get(square);
  const straight = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // prettier-ignore
  const diagonal = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; // prettier-ignore
  const directions = { r: straight, b: diagonal, q: [...straight, ...diagonal] }[type] || [];
  return directions.map(([dx, dy]) => {
    const met = [];
    let x = square.charCodeAt(0) + dx;
    let y = +square[1] + dy;
    while (x >= 97 && x <= 104 && y >= 1 && y <= 8) {
      const piece = chess.get(String.fromCharCode(x) + y);
      if (piece) met.push({ ...piece, square: String.fromCharCode(x) + y });
      x += dx;
      y += dy;
    }
    return met;
  });
}

function isBackRankMate(move) {
  const chess = new Chess(move.after);
  const enemy = other(move.color);
  const [king] = chess.findPiece({ type: 'k', color: enemy });
  const home = enemy === 'w' ? '1' : '8';
  const front = enemy === 'w' ? '2' : '7';
  if (king[1] !== home || move.to[1] !== home || !/[rq]/.test(move.promotion || move.piece)) return false;
  const file = king.charCodeAt(0);
  const shield = [file - 1, file, file + 1].filter(
    (x) =>
      chess.get(String.fromCharCode(x) + front)?.type === 'p' &&
      chess.get(String.fromCharCode(x) + front).color === enemy,
  );
  return shield.length >= 2;
}

/** Thème d'une position dont le premier coup de `line` est le seul bon. */
function themeOf(fen, line, best) {
  const [move, reply, next] = line;
  const side = move.color;
  if (best.mate === 1) return isBackRankMate(move) ? 'mat-couloir' : 'mat-en-1';
  if (best.mate === 2) return line[2] && isBackRankMate(line[2]) ? 'mat-couloir' : 'mat-en-2';
  if (best.mate) return null;

  const before = new Chess(fen);
  const after = new Chess(move.after);
  if (lastingGain(fen, line, side) < 2 || best.value < 120) return null;
  if (move.captured && PIECE_VALUE[move.captured] >= 3) {
    const defenders = before.attackers(move.to, other(side));
    if (!defenders.length) return 'piece-gratuite';
    // La pièce paraît défendue, mais son défenseur est cloué sur le roi et ne peut pas reprendre.
    const looksDefended = defenders.some((square) => before.get(square).type !== 'k');
    const canRetake = after.moves({ verbose: true }).some((answer) => answer.to === move.to);
    return looksDefended && !canRetake && !after.isCheck() ? 'clouage' : null;
  }
  if (!next?.captured || PIECE_VALUE[next.captured] < 3 || !reply) return null;

  const isTarget = (piece) =>
    piece.type === 'k' || (PIECE_VALUE[piece.type] >= 3 && isInDanger(after, piece, [move.to]));
  const targets = piecesOf(after, other(side)).filter(
    (piece) => after.attackers(piece.square, side).includes(move.to) && isTarget(piece),
  );
  const slider = rays(after, move.to).filter(
    (met) => met.length > 1 && met[0].color !== side && met[1].color !== side,
  );

  // Attaque à la découverte : une autre pièce attaque à travers la case quittée.
  const discovered = piecesOf(after, side).some((piece) => {
    if (piece.square === move.to || !/[brq]/.test(piece.type)) return false;
    const opened = piecesOf(after, other(side)).filter(
      (enemy) =>
        after.attackers(enemy.square, side).includes(piece.square) &&
        !before.attackers(enemy.square, side).includes(piece.square) &&
        (enemy.type === 'k' || isInDanger(after, enemy, [piece.square])),
    );
    return opened.some(
      (enemy) => enemy.type === 'k' || (next.from === piece.square && next.to === enemy.square),
    );
  });
  if (discovered) return 'decouverte';

  const skewer = slider.some(
    ([first, second]) =>
      /[kq]/.test(first.type) &&
      next.from === move.to &&
      next.to === second.square &&
      PIECE_VALUE[second.type] >= 3,
  );
  if (skewer) return 'enfilade';
  if (targets.length >= 2 && next.from === move.to) return 'fourchette';
  const pin = slider.some(
    ([first, second]) =>
      first.type !== 'p' && first.type !== 'k' && second.type === 'k' && next.to === first.square,
  );
  return pin ? 'clouage' : null;
}

/** Positions où il faut défendre : parer un mat, ou sauver une pièce attaquée. */
async function defenceTheme(chess, top) {
  if (chess.isCheck() || top[0].value < -80 || top[0].value > 250) return null;
  const side = chess.turn();
  const threat = mateThreat(chess, other(side));
  if (threat) return top[1] && top[0].value - top[1].value >= 250 ? 'parer-mat' : null;

  const inDanger = piecesOf(chess, side).filter(
    (piece) => PIECE_VALUE[piece.type] >= 3 && isInDanger(chess, piece),
  );
  if (inDanger.length !== 1) return null;
  const move = chess.move(fromUci(top[0].pv[0]));
  chess.undo();
  if (move.captured || valueAt(chess, inDanger[0].square) < 3) return null;
  const good = top.filter((line) => top[0].value - line.value < 90).length;
  return good <= 2 && top.length === 5 ? 'piece-en-danger' : null;
}

/** Le coup joué crée-t-il la forme d'une fourchette, d'un clouage, d'une enfilade ou d'une découverte ? */
function makesPattern(chess, move) {
  const side = move.color;
  const after = new Chess(move.after);
  const strong = (piece) => piece.color !== side && /[nbrqk]/.test(piece.type);
  const aligned = rays(after, move.to).some((met) => met.length > 1 && strong(met[0]) && strong(met[1]));
  if (aligned) return true;
  const attacked = piecesOf(after, other(side)).filter(
    (piece) => strong(piece) && after.attackers(piece.square, side).includes(move.to),
  );
  if (attacked.length > 1) return true;
  return piecesOf(chess, side).some(
    (piece) =>
      /[brq]/.test(piece.type) &&
      piece.square !== move.from &&
      rays(chess, piece.square).some((met) => met[0]?.square === move.from && met[1] && strong(met[1])),
  );
}

/** Même position avec une pièce déplacée au hasard, ou null si elle n'est pas possible. */
function mutate(chess) {
  const pieces = [...piecesOf(chess, 'w'), ...piecesOf(chess, 'b')].filter(({ type }) =>
    /[nbrqk]/.test(type),
  );
  const { square, type, color } = pieces[Math.floor(random() * pieces.length)];
  const target = SQUARES[Math.floor(random() * 64)];
  if (chess.get(target)) return null;
  const copy = new Chess(chess.fen());
  copy.remove(square);
  if (!copy.put({ type, color }, target)) return null;
  const [, turn] = copy.fen().split(' ');
  const [king] = copy.findPiece({ type: 'k', color: other(turn) });
  if (copy.isAttacked(king, turn) || copy.isCheck()) return null;
  try {
    // Après un déplacement de roi ou de tour, les droits de roque n'ont plus de sens.
    return new Chess(`${copy.fen().split(' ')[0]} ${turn} - - 0 ${chess.moveNumber()}`);
  } catch {
    return null;
  }
}

/** Cherche les thèmes rares dans des variantes d'une position. */
async function studyVariants(chess) {
  if (chess.moveNumber() < 8) return;
  for (let i = 0; i < 40; i++) {
    const variant = mutate(chess);
    if (!variant) continue;
    const top = await engine.search(variant.fen(), { depth: 7, lines: 2 });
    if (top.length < 2 || top[0].mate || top[0].value < 120 || top[0].value - top[1].value < 200) continue;
    const move = variant.move(fromUci(top[0].pv[0]));
    variant.undo();
    const defenders = variant.attackers(move.to, other(move.color));
    const isFree = move.captured && !defenders.length;
    const isPinned = move.captured && defenders.length && !/[+#]/.test(move.san);
    if (!isFree && (isPinned || makesPattern(variant, move))) await study(variant);
  }
}

const puzzles = [];
const seen = new Set();
const count = {};

async function study(chess) {
  if (chess.moveNumber() < 5) return;
  const fen = chess.fen();
  const quick = await engine.search(fen, { depth: 9, lines: 5 });
  if (quick.length < 2) return;
  const gap = quick[0].value - quick[1].value;
  const defence = await defenceTheme(chess, quick);
  if (gap < 200 && !defence) return;

  const deep = await engine.search(fen, { depth: 15, movetime: 1500, lines: 5 });
  if (deep[0].pv[0] !== quick[0].pv[0]) return;
  const line = playLine(fen, deep[0].pv, 12);
  let theme = await defenceTheme(chess, deep);
  if (!theme) {
    const isUnique =
      deep[0].mate > 0
        ? !(deep[1].mate > 0 && deep[1].mate <= deep[0].mate + 1)
        : deep[1].value < 100 && deep[0].value - deep[1].value >= 200;
    theme = isUnique ? themeOf(fen, line, deep[0]) : null;
  }
  const key = fen.split(' ')[0];
  if (!theme || seen.has(key)) return;
  seen.add(key);

  // Plus le bon coup est vu tôt par le moteur, plus l'exercice est facile.
  let ease = 1;
  while (ease < 9 && (await engine.search(fen, { depth: ease }))[0]?.pv[0] !== deep[0].pv[0]) ease++;
  const pieces = SQUARES.filter((square) => chess.get(square)).length;
  const length = deep[0].mate > 0 ? 2 * deep[0].mate - 1 : 1;
  puzzles.push({
    theme,
    fen,
    line: deep[0].pv.slice(0, Math.max(length, 8)),
    length,
    level: ease * 10 + pieces,
  });
  count[theme] = (count[theme] || 0) + 1;
}

while (Date.now() < end) {
  const chess = new Chess();
  while (!chess.isGameOver() && chess.history().length < 110 && Date.now() < end) {
    await (mode === 'rares' ? studyVariants : study)(chess);
    // Un coup sur six est joué au hasard ou presque : cela crée des fautes de débutant.
    const tolerance = random() < 0.17 ? 400 : 35;
    const top = await engine.search(chess.fen(), { depth: 4, lines: 14 });
    chess.move(
      fromUci(
        pickMove(
          top.map((line) => ({ move: line.pv[0], cp: line.value })),
          tolerance,
          random(),
        ),
      ),
    );
  }
}
engine.stop();
writeFileSync(output, JSON.stringify(puzzles));
console.log(seed, puzzles.length, JSON.stringify(count));
