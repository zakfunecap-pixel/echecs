// Explique en français une suite de coups du moteur : ce que fait chaque coup, et où la suite mène.
// Tout est vérifié sur l'échiquier (prises, menaces, protections). Quand rien n'est certain, on le dit
// simplement : mieux vaut « coup calme » qu'une idée inventée.
import { Chess, SQUARES } from '../../vendor/chess.js';
import {
  chancesFor,
  describeMaterial,
  materialBalance,
  lastingGain,
  PIECE_VALUE,
  playLine,
} from './analysis.js';
import { spoken } from './words.js';

const SHOWN_MOVES = 8;
const OPENING_MOVES = 12;
const NAME = { p: 'le pion', n: 'le cavalier', b: 'le fou', r: 'la tour', q: 'la dame', k: 'le roi' };

const other = (color) => (color === 'w' ? 'b' : 'w');
const at = ({ type, square }) => (type === 'k' ? 'le roi' : `${NAME[type]} en ${square}`);
export const piecesOf = (chess, color) =>
  chess
    .board()
    .flat()
    .filter((piece) => piece?.color === color);

/** Une pièce est en danger si une pièce moins chère l'attaque, ou si rien ne la protège. */
export function isInDanger(chess, piece, attackers = chess.attackers(piece.square, other(piece.color))) {
  if (piece.type === 'k' || !attackers.length) return false;
  const cheapest = Math.min(...attackers.map((square) => PIECE_VALUE[chess.get(square).type] || 100));
  const isDefended = chess.attackers(piece.square, piece.color).length > 0;
  return cheapest < PIECE_VALUE[piece.type] || !isDefended;
}

/** Mat en un que le camp qui vient de jouer menace, si l'adversaire passait son tour. */
export function mateThreat(chess, color) {
  if (chess.isCheck() || chess.isGameOver()) return null;
  const fields = chess.fen().split(' ');
  fields[1] = color;
  fields[3] = '-';
  try {
    return new Chess(fields.join(' ')).moves().find((san) => san.endsWith('#')) || null;
  } catch {
    return null; // position impossible une fois le trait inversé
  }
}

const isOpenFile = (chess, file) =>
  chess
    .board()
    .flat()
    .every((piece) => !piece || piece.type !== 'p' || piece.square[0] !== file);

const joined = (names) =>
  names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names.at(-1)}` : names[0];

/** Pièces visées par celle qui vient de jouer. Aucune si elle va être reprise : la menace n'existe pas vraiment. */
export function targetsOf(move, after = new Chess(move.after)) {
  const { color, to } = move;
  if (isInDanger(after, { type: move.promotion || move.piece, square: to, color })) return [];
  return piecesOf(after, other(color)).filter((enemy) => {
    if (!after.attackers(enemy.square, color).includes(to)) return false;
    if (enemy.type === 'k') return true;
    return isInDanger(after, enemy, [to]) && (enemy.type !== 'p' || !move.captured);
  });
}

/**
 * Ce que fait un coup, en une phrase sans sujet : « prend le cavalier en f6 et menace la dame en d8 ».
 * @param {import('../../vendor/chess.js').Move} move
 * @param {import('../../vendor/chess.js').Move} [previous] coup juste avant, pour reconnaître une reprise
 */
export function describeMove(move, previous) {
  const before = new Chess(move.before);
  const after = new Chess(move.after);
  const { color, piece, to, from } = move;
  const type = move.promotion || piece;
  if (after.isCheckmate()) return 'fait échec et mat';
  if (after.isGameOver()) return 'amène une position nulle';

  const facts = [];
  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    facts.push("met le roi à l'abri et rapproche la tour du centre");
  }
  if (move.captured) {
    const isRecapture = previous?.captured && previous.to === to;
    const square = move.isEnPassant() ? 'en passant' : `en ${to}`;
    facts.push(`${isRecapture ? 'reprend' : 'prend'} ${NAME[move.captured]} ${square}`);
  }
  if (move.promotion) facts.push(`transforme le pion en ${NAME[type].split(' ')[1]}`);

  const holds = !isInDanger(after, { type, square: to, color });
  const checks = after.isCheck();
  const attacked = targetsOf(move, after).filter(({ type: target }) => target !== 'k');
  if (checks && attacked.length) facts.push(`fait échec et attaque aussi ${joined(attacked.map(at))}`);
  else if (checks) facts.push('fait échec');
  else if (attacked.length > 1) facts.push(`attaque à la fois ${joined(attacked.map(at))}`);
  else if (attacked.length) facts.push(`attaque ${at(attacked[0])}`);

  const mate = mateThreat(after, color);
  if (mate) facts.push(`menace mat par ${spoken(mate.replace('#', ''))}`);

  if (before.isCheck() && !facts.length) {
    if (piece === 'k') facts.push("sort le roi de l'échec");
    else facts.push("pare l'échec");
  }
  const moved = { type: piece, square: from, color };
  if (!move.captured && isInDanger(before, moved) && holds) {
    facts.push(`met ${NAME[piece]} à l'abri`);
  }
  const saved = piecesOf(before, color).filter(
    (friend) =>
      friend.square !== from &&
      isInDanger(before, friend) &&
      after.get(friend.square) &&
      !isInDanger(after, friend),
  );
  const isShielded = (friend) => !after.attackers(friend.square, other(color)).length;
  const shielded = saved.filter(isShielded);
  const defended = saved.filter((friend) => !isShielded(friend));
  if (defended.length) facts.push(`protège ${joined(defended.map(at))}`);
  if (shielded.length) facts.push(`pare l'attaque sur ${joined(shielded.map(at))}`);

  if (!facts.length) facts.push(describeQuietMove(move, before, after));
  return joined(facts.slice(0, 2));
}

const canCastleSoon = (chess, color) => {
  const { k, q } = chess.getCastlingRights(color);
  const rank = color === 'w' ? '1' : '8';
  const isFree = (files) => [...files].every((file) => !chess.get(file + rank));
  return (k && isFree('fg')) || (q && isFree('bcd'));
};

/** Nombre de cases qu'une pièce contrôle. */
const reach = (chess, square, color) =>
  SQUARES.filter((target) => chess.attackers(target, color).includes(square)).length;

function isPassedPawn(chess, square, color) {
  const file = square.charCodeAt(0);
  const ahead = (rank) => (color === 'w' ? rank > +square[1] : rank < +square[1]);
  return piecesOf(chess, other(color)).every(
    ({ type, square: s }) => type !== 'p' || Math.abs(s.charCodeAt(0) - file) > 1 || !ahead(+s[1]),
  );
}

/** Petit coup de pion sur un côté : sortie du fou, case de fuite pour le roi, case contrôlée. */
function describeSidePawn(to, color, friends) {
  const [file, rank] = to;
  const home = color === 'w' ? '1' : '8';
  const has = (type, squares) => friends.some((p) => p.type === type && squares.includes(p.square));
  if (/[bg]/.test(file) && rank === (color === 'w' ? '3' : '6')) {
    if (has('b', [(file === 'b' ? 'c' : 'f') + home])) return 'prépare la sortie du fou';
  }
  if (file === 'h' && has('k', [`g${home}`, `h${home}`])) return 'donne une case de fuite au roi';
  if (file === 'a' && has('k', [`b${home}`, `a${home}`])) return 'donne une case de fuite au roi';
  const next = +rank + (color === 'w' ? 1 : -1);
  if (file === 'a' || file === 'h') return `contrôle la case ${file === 'a' ? 'b' : 'g'}${next}`;
  return 'avance un pion, sans menace directe';
}

/** Idée d'un coup sans prise, sans échec et sans menace. */
function describeQuietMove(move, before, after) {
  const { piece, from, to, color } = move;
  const homeRank = color === 'w' ? '1' : '8';
  const isOpening = before.moveNumber() <= OPENING_MOVES;
  if (before.moves().length === 1) return 'est le seul coup possible';

  const friends = piecesOf(after, color);
  if (piece === 'p') {
    if (isPassedPawn(after, to, color)) return "avance un pion passé, que plus aucun pion adverse n'arrête";
    if (/^[de][45]$/.test(to)) return 'prend de la place au centre';
    const freed = friends.find(
      ({ type, square }) =>
        /[bq]/.test(type) && reach(after, square, color) - reach(before, square, color) >= 2,
    );
    if (freed) return `ouvre le passage ${freed.type === 'b' ? 'au fou' : 'à la dame'}`;
    const challenged = piecesOf(after, other(color)).find(
      ({ type, square }) => type === 'p' && after.attackers(square, color).includes(to),
    );
    if (challenged) return `attaque le pion en ${challenged.square} pour ouvrir le jeu`;
    const centre = friends.find(
      ({ type, square }) =>
        type === 'p' && /^[cdef][3-6]$/.test(square) && after.attackers(square, color).includes(to),
    );
    if (centre) return `soutient le pion en ${centre.square}`;
    return describeSidePawn(to, color, friends);
  }

  const rival = piecesOf(after, other(color)).find(
    ({ type, square }) => type === piece && piece !== 'k' && after.attackers(square, color).includes(to),
  );
  if (rival) return `propose l'échange avec ${at(rival)}`;
  const isDeveloping = /[nb]/.test(piece) && from[1] === homeRank && isOpening;
  if (isDeveloping) {
    const castle = !canCastleSoon(before, color) && canCastleSoon(after, color) ? ' et prépare le roque' : '';
    return `met ${NAME[piece]} en jeu${castle}`;
  }
  if (piece === 'r' && from[0] !== to[0] && isOpenFile(after, to[0])) return 'prend une colonne ouverte';
  if (piece === 'k') {
    const distance = (square) => Math.max(Math.abs(square.charCodeAt(0) - 100.5), Math.abs(square[1] - 4.5));
    const isEndgame = !after
      .board()
      .flat()
      .some((p) => p?.type === 'q');
    if (isEndgame && distance(to) < distance(from)) return 'rapproche le roi du centre';
    return 'déplace le roi, sans menace directe';
  }
  const gain = reach(after, to, color) - reach(before, from, color);
  if (gain >= 3) return `place ${NAME[piece]} sur une case plus active`;
  const attackedPawn = friends.find(
    ({ type, square }) =>
      type === 'p' &&
      after.attackers(square, other(color)).length &&
      after.attackers(square, color).includes(to),
  );
  if (attackedPawn) return `ajoute une défense au pion en ${attackedPawn.square}`;
  return `replace ${NAME[piece]}, sans menace directe`;
}

/**
 * Prépare une suite du moteur pour l'affichage.
 * @param {string} fen position de départ
 * @param {import('./analysis.js').Evaluation} evaluation évaluation de cette position
 * @param {'w'|'b'} side camp de l'utilisateur
 * @returns {{moves: object[], notes: string[], summary: string}} notes[i] explique moves[i]
 */
export function explainLine(fen, evaluation, side) {
  const moves = playLine(fen, evaluation.pv, SHOWN_MOVES);
  const notes = moves.map((move, i) => {
    const who = move.color === side ? 'Ton coup' : 'Sa réponse';
    return `${who} ${describeMove(move, moves[i - 1])}.`;
  });
  return { moves, notes, summary: summarize(fen, evaluation, side) };
}

/** Où mène la suite, du point de vue de l'utilisateur. */
export function summarize(fen, evaluation, side) {
  if (evaluation.mate) {
    const isMine = evaluation.mate > 0 === (side === 'w');
    const count = Math.abs(evaluation.mate);
    return isMine
      ? `L'idée : tu forces le mat en ${count} coup${count > 1 ? 's' : ''}.`
      : `L'idée : ton adversaire force le mat en ${count} coup${count > 1 ? 's' : ''}.`;
  }
  const gain = lastingGain(fen, playLine(fen, evaluation.pv, 10), side);
  const chances = `Tes chances sont alors d'environ ${Math.round(chancesFor(evaluation, side))} %.`;
  // Quand le camp était en retard au départ, il ne gagne pas : il récupère ce qu'il vient de perdre.
  const balance = materialBalance(fen, side);
  if (gain >= 2) {
    return `L'idée : tu ${balance < 0 ? 'récupères' : 'gagnes'} ${describeMaterial(gain)}. ${chances}`;
  }
  if (gain <= -2) {
    return `L'idée : ton adversaire ${balance > 0 ? 'récupère' : 'gagne'} ${describeMaterial(-gain)}. ${chances}`;
  }
  return `Le matériel reste à peu près égal dans cette suite. ${chances}`;
}
