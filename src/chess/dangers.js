// Menaces contre l'utilisateur, surtout les menaces cachées : ce que l'adversaire prépare avant que ça tombe.
//
//   mate     il mate au prochain coup si l'on ne fait rien
//   aim      une pièce vise une case à côté du roi, et une deuxième peut venir y donner le mat
//   rank     le roi est enfermé sur sa rangée : une tour ou une dame peut venir y mater
//   fork     un coup sans risque attaque deux cibles à la fois
//   take     une pièce est déjà attaquée, et mal défendue
//   behind   une pièce adverse en cache une autre : si elle s'écarte, le roi ou la dame est attaqué
//   guard    une seule pièce empêche le mat : si elle bouge ou se fait prendre, c'est fini
//   siege    deux pièces visent un pion à côté du roi, que lui seul défend
//
// Tout est lu sur l'échiquier, sans moteur : c'est immédiat, même hors ligne. Une menace n'est donnée que si
// le mat ou l'attaque est vérifié en jouant les coups.
import { Chess } from '../../vendor/chess.js';
import { t } from '../i18n.js';
import { PIECE_VALUE } from './analysis.js';
import { joined } from './lines.js';
import { capital } from './words.js';

const FILES = 'abcdefgh';
const DIAGONALS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const STRAIGHTS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const JUMPS = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];
const RAYS = { b: DIAGONALS, r: STRAIGHTS, q: [...DIAGONALS, ...STRAIGHTS] };
const KING_VALUE = 100;
const MIN_TARGET = 3; // en dessous d'une pièce, ce n'est pas la peine d'alerter

const other = (color) => (color === 'w' ? 'b' : 'w');
const valueOf = (type) => (type === 'k' ? KING_VALUE : PIECE_VALUE[type]);

function shift(square, dx, dy) {
  const x = FILES.indexOf(square[0]) + dx;
  const y = +square[1] + dy;
  return x >= 0 && x < 8 && y >= 1 && y <= 8 ? FILES[x] + y : null;
}

// ---------- Un échiquier léger : case → { type, color } ----------
// chess.js écrit les coups et les positions à chaque essai ; ici il y en a trop pour attendre.

const boardOf = (fen) =>
  new Map(
    new Chess(fen)
      .board()
      .flat()
      .filter(Boolean)
      .map(({ type, color, square }) => [square, { type, color, square }]),
  );

function moved(board, from, to, promotion) {
  const next = new Map(board);
  const piece = next.get(from);
  next.delete(from);
  next.set(to, { ...piece, type: promotion || piece.type, square: to });
  return next;
}

function without(board, square) {
  const next = new Map(board);
  next.delete(square);
  return next;
}

/** Cases vues par une pièce : jusqu'au premier obstacle, compris. */
function seenFrom(board, { type, color, square }) {
  if (type === 'n') return JUMPS.map(([dx, dy]) => shift(square, dx, dy)).filter(Boolean);
  if (type === 'k') return RAYS.q.map(([dx, dy]) => shift(square, dx, dy)).filter(Boolean);
  if (type === 'p') return [-1, 1].map((dx) => shift(square, dx, color === 'w' ? 1 : -1)).filter(Boolean);
  const squares = [];
  for (const [dx, dy] of RAYS[type]) {
    for (let at = shift(square, dx, dy); at; at = shift(at, dx, dy)) {
      squares.push(at);
      if (board.has(at)) break;
    }
  }
  return squares;
}

const piecesOf = (board, color) => [...board.values()].filter((piece) => piece.color === color);
const attackersOf = (board, square, color) =>
  piecesOf(board, color).filter((piece) => seenFrom(board, piece).includes(square));
const kingOf = (board, color) => piecesOf(board, color).find(({ type }) => type === 'k').square;
const isChecked = (board, color) => attackersOf(board, kingOf(board, color), other(color)).length > 0;

/** Cases où une pièce peut aller. Le roi adverse n'attaque pas : il ne compte pas dans les menaces. */
function destinations(board, piece) {
  const seen = seenFrom(board, piece).filter((square) => board.get(square)?.color !== piece.color);
  if (piece.type !== 'p') return seen;
  const captures = seen.filter((square) => board.has(square));
  const dy = piece.color === 'w' ? 1 : -1;
  const one = shift(piece.square, 0, dy);
  if (!one || board.has(one)) return captures;
  const two = shift(one, 0, dy);
  const isFirst = piece.square[1] === (piece.color === 'w' ? '2' : '7');
  return [...captures, one, ...(isFirst && !board.has(two) ? [two] : [])];
}

function isMate(board, side) {
  if (!isChecked(board, side)) return false;
  let fen = '';
  for (let y = 8; y; y--) {
    let empty = 0;
    for (const file of FILES) {
      const piece = board.get(file + y);
      if (!piece) empty++;
      else {
        fen += (empty || '') + (piece.color === 'w' ? piece.type.toUpperCase() : piece.type);
        empty = 0;
      }
    }
    fen += (empty || '') + (y > 1 ? '/' : '');
  }
  return new Chess(`${fen} ${side} - - 0 1`, { skipValidation: true }).isCheckmate();
}

/** Une pièce de `color` posée en `square` peut-elle y être prise avec profit ? */
function isSafe(board, square) {
  const { type, color } = board.get(square);
  const attackers = attackersOf(board, square, other(color));
  if (!attackers.length) return true;
  const isDefended = attackersOf(board, square, color).length > 0;
  return isDefended && Math.min(...attackers.map((piece) => valueOf(piece.type))) >= valueOf(type);
}

const isNear = (a, b) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(a[1] - b[1])) === 1;

// ---------- Menaces ----------

/** Mats que `rival` donnerait en jouant tout de suite. */
function matesIn(board, rival) {
  const side = other(rival);
  const king = kingOf(board, side);
  const found = [];
  for (const piece of piecesOf(board, rival)) {
    for (const to of destinations(board, piece)) {
      if (to === king) continue;
      const promotion = piece.type === 'p' && /[18]/.test(to) ? 'q' : undefined;
      const after = moved(board, piece.square, to, promotion);
      if (isMate(after, side) && !isChecked(after, rival)) found.push({ piece, to });
    }
  }
  return found;
}

const helpersOf = (board, piece, square) =>
  attackersOf(without(board, piece.square), square, piece.color).filter(({ type }) => type !== 'k');

/** Un coup tranquille et sans risque, puis le mat à côté du roi ou sur sa rangée. */
function plannedMates(board, rival) {
  const side = other(rival);
  const king = kingOf(board, side);
  const around = RAYS.q
    .map(([dx, dy]) => shift(king, dx, dy))
    .filter((square) => square && board.get(square)?.color !== rival);
  const isHome = king[1] === (side === 'w' ? '1' : '8');
  const found = [];
  for (const piece of piecesOf(board, rival)) {
    if (!/[qrbn]/.test(piece.type)) continue;
    // Cases où cette pièce serait soutenue en arrivant : ailleurs, le roi n'a qu'à la prendre.
    const targets = around.filter((square) => helpersOf(board, piece, square).length);
    const rank = isHome && /[qr]/.test(piece.type) ? [...FILES].map((file) => file + king[1]) : [];
    if (!targets.length && !rank.length) continue;
    for (const first of destinations(board, piece)) {
      if (board.has(first)) continue;
      const ready = moved(board, piece.square, first);
      const seen = seenFrom(ready, ready.get(first));
      const lasts = [...targets, ...rank].filter((square) => seen.includes(square) && square !== king);
      if (!lasts.length || !isSafe(ready, first) || isChecked(ready, side) || isChecked(ready, rival))
        continue;
      const last = lasts.find((square) => isMate(moved(ready, first, square), side));
      if (!last) continue;
      const helpers = helpersOf(board, piece, last);
      found.push({
        type: isNear(last, king) && helpers.length ? 'aim' : 'rank',
        piece,
        first,
        last,
        helpers,
      });
    }
  }
  return found;
}

/** Un coup sans risque qui attaque deux cibles : il n'y en aura qu'une de sauvée. */
function forks(board, rival) {
  const side = other(rival);
  const found = [];
  for (const piece of piecesOf(board, rival)) {
    if (piece.type === 'k') continue;
    for (const to of destinations(board, piece)) {
      // Prendre une pièce au passage est déjà signalé, voir takes().
      if (valueOf(board.get(to)?.type) >= MIN_TARGET || (piece.type === 'p' && /[18]/.test(to))) continue;
      const after = moved(board, piece.square, to);
      const attacker = after.get(to);
      const targets = seenFrom(after, attacker)
        .map((square) => after.get(square))
        .filter((target) => {
          if (target?.color !== side || valueOf(target.type) < MIN_TARGET) return false;
          return (
            valueOf(target.type) > valueOf(piece.type) || !attackersOf(after, target.square, side).length
          );
        });
      if (targets.length < 2 || !isSafe(after, to) || isChecked(after, rival)) continue;
      const already = seenFrom(board, piece);
      if (targets.every(({ square }) => already.includes(square))) continue;
      const hasCheck = targets.some(({ type }) => type === 'k');
      // Sans échec, une pièce attaquée peut en prendre une autre en partant : seules les petites pièces comptent.
      if (!hasCheck && !/[np]/.test(piece.type)) continue;
      found.push({ type: 'fork', piece, first: to, targets });
    }
  }
  return found;
}

/** Pièces de l'utilisateur que l'adversaire peut prendre avec profit. */
function takes(board, side) {
  return piecesOf(board, side)
    .filter(({ type, square }) => type !== 'k' && valueOf(type) >= MIN_TARGET && !isSafe(board, square))
    .map((target) => {
      const [piece] = attackersOf(board, target.square, other(side)).sort(
        (a, b) => valueOf(a.type) - valueOf(b.type),
      );
      return { type: 'take', piece, target, isBare: !attackersOf(board, target.square, side).length };
    });
}

/** Une pièce adverse derrière une autre, sur la ligne du roi ou de la dame. */
function discoveries(board, side) {
  const rival = other(side);
  const found = [];
  for (const piece of piecesOf(board, rival)) {
    for (const [dx, dy] of RAYS[piece.type] || []) {
      const line = [];
      for (let at = shift(piece.square, dx, dy); at && line.length < 2; at = shift(at, dx, dy)) {
        if (board.has(at)) line.push(board.get(at));
      }
      const [front, target] = line;
      if (target?.color !== side || front.color !== rival || !/[kq]/.test(target.type)) continue;
      if (valueOf(target.type) <= valueOf(piece.type) || !/[nbr]/.test(front.type)) continue;
      found.push({ type: 'behind', piece, front, target });
    }
  }
  return found;
}

/** Un mat qui n'existe pas encore, à une pièce près. */
function guards(board, side) {
  const rival = other(side);
  const king = kingOf(board, side);
  const found = [];
  for (const [dx, dy] of RAYS.q) {
    const last = shift(king, dx, dy);
    if (!last || board.get(last)?.color === rival) continue;
    const defenders = attackersOf(board, last, side).filter(({ type }) => type !== 'k');
    if (defenders.length !== 1) continue;
    const [guard] = defenders;
    const open = without(board, guard.square);
    if (isChecked(open, side)) continue;
    for (const piece of attackersOf(board, last, rival)) {
      if (piece.type === 'p' || piece.type === 'k') continue;
      const helpers = helpersOf(board, piece, last);
      if (helpers.length && isMate(moved(open, piece.square, last), side))
        found.push({ type: 'guard', piece, last, helpers, guard });
    }
  }
  return found;
}

/** Deux pièces sur le même pion, devant ou l'une derrière l'autre : le roi ne pourra pas reprendre. */
function sieges(board, side) {
  const rival = other(side);
  const king = kingOf(board, side);
  const found = [];
  for (const [dx, dy] of RAYS.q) {
    const last = shift(king, dx, dy);
    const target = last && board.get(last);
    if (target?.type !== 'p' || target.color !== side) continue;
    if (attackersOf(board, last, side).some(({ type }) => type !== 'k')) continue;
    const pieces = attackersOf(board, last, rival).filter(({ type }) => type !== 'k');
    for (const piece of pieces.sort((a, b) => valueOf(a.type) - valueOf(b.type))) {
      const helpers = helpersOf(board, piece, last);
      if (!helpers.length) continue;
      found.push({ type: 'siege', piece, last, target, helpers });
      break;
    }
  }
  return found;
}

// ---------- Tri ----------

const QUIET_MATE = 6; // mat en préparation : passe après une tour perdue tout de suite, avant un cavalier
const SHELTER = 2; // un pion perdu, et le roi à découvert
const KEPT = 3;
const MEMORY = 200;

/** Gravité, en points de pièces. */
function weightOf({ type, piece, target, targets, isBare }) {
  if (type === 'mate') return KING_VALUE;
  if (type === 'aim' || type === 'rank') return QUIET_MATE;
  if (type === 'take') return valueOf(target.type) - (isBare ? 0 : valueOf(piece.type));
  if (type === 'siege') return SHELTER;
  if (type !== 'fork') return MIN_TARGET - (type === 'guard' ? 0.5 : 0.6);
  // Le roi doit bouger : c'est l'autre cible qui sera perdue.
  const [, second] = targets.map((one) => valueOf(one.type)).sort((a, b) => b - a);
  return second - 0.5;
}

/** Une seule alerte par idée : « dame en f3 » et « dame en h5 » préparent le même mat. */
const ideaOf = ({ type, piece, last, target }) =>
  [type, type === 'aim' || type === 'rank' ? last : piece.square, target?.square].join();

function find(fen, side) {
  const board = boardOf(fen);
  const rival = other(side);
  if (isChecked(board, side) || isChecked(board, rival)) return [];
  const [mate] = matesIn(board, rival).sort((a, b) => valueOf(b.piece.type) - valueOf(a.piece.type));
  const found = mate
    ? [{ type: 'mate', piece: mate.piece, last: mate.to, helpers: helpersOf(board, mate.piece, mate.to) }]
    : [
        ...plannedMates(board, rival),
        ...forks(board, rival),
        ...takes(board, side),
        ...guards(board, side),
        ...discoveries(board, side),
        ...sieges(board, side),
      ];
  const sorted = found.sort((a, b) => weightOf(b) - weightOf(a));
  return [...new Map(sorted.reverse().map((danger) => [ideaOf(danger), danger])).values()]
    .sort((a, b) => weightOf(b) - weightOf(a))
    .slice(0, KEPT);
}

const known = new Map();

/**
 * Menaces contre `side`, la plus grave d'abord. Vide si son roi est déjà en échec : le danger se voit.
 * @param {string} fen
 * @param {'w'|'b'} side camp de l'utilisateur
 * @returns {object[]} { type, piece, first?, last?, helpers?, targets?, target?, front?, guard? }
 *   piece : la pièce qui menace ; first : où elle va d'abord ; last : où elle mate
 */
export function dangersFor(fen, side) {
  const key = `${side} ${fen}`;
  if (!known.has(key)) {
    if (known.size >= MEMORY) known.delete(known.keys().next().value);
    known.set(key, find(fen, side));
  }
  return known.get(key);
}

/** Une menace que l'on ne voit pas d'un coup d'œil, à la différence d'une pièce simplement attaquée. */
export const isHidden = ({ type }) => type !== 'take';

// ---------- Texte et flèches ----------

const HIS = {
  p: t`son pion`,
  n: t`son cavalier`,
  b: t`son fou`,
  r: t`sa tour`,
  q: t`sa dame`,
  k: t`son roi`,
};
const YOURS = {
  n: t`ton cavalier`,
  b: t`ton fou`,
  r: t`ta tour`,
  q: t`ta dame`,
  k: t`ton roi`,
};
const placed = ({ type, square }) => (type === 'k' ? YOURS.k : t`${YOURS[type]} en ${square}`);

/** @returns {{title: string, text: string, advice: string}} ce qu'il menace, et comment s'en protéger */
export function describeDanger({ type, piece, first, last, helpers, targets, target, front, guard, isBare }) {
  const his = HIS[piece.type];
  const helper = helpers?.length && HIS[helpers[0].type];
  const title = type === 'mate' ? t`Danger : mat` : type === 'take' ? t`Danger` : t`Menace cachée`;
  const [text, advice] = {
    mate: () => [
      helper
        ? t`${capital(his)} peut mater tout de suite en ${last}, avec l'aide de ${helper}.`
        : t`${capital(his)} peut mater tout de suite en ${last}.`,
      t`Pare ce mat avant tout le reste.`,
    ],
    aim: () => [
      t`${capital(his)} peut venir en ${first}, puis mater en ${last} avec l'aide de ${helper}.`,
      t`Chasse une des deux pièces, ferme la ligne, ou défends la case ${last}.`,
    ],
    rank: () => [
      t`Ton roi est enfermé : ${his} peut venir en ${first}, puis mater en ${last}.`,
      t`Donne une case de fuite à ton roi, en avançant un pion devant lui.`,
    ],
    fork: () => [
      t`${capital(his)} peut venir en ${first} et attaquer d'un coup ${joined(targets.map(placed))}.`,
      t`Défends la case ${first}, ou écarte une des deux pièces.`,
    ],
    take: () => [
      isBare
        ? t`Rien ne défend ${placed(target)}, et ${his} l'attaque.`
        : t`${capital(his)} attaque ${placed(target)}, qui vaut plus cher.`,
      t`Bouge, défends, ou prends l'attaquant.`,
    ],
    behind: () => [
      t`Derrière ${HIS[front.type]}, ${his} vise ${placed(target)}. Si la pièce de devant bouge, tu es attaqué.`,
      t`Quitte cette ligne avant qu'elle ne s'ouvre.`,
    ],
    guard: () => [
      t`Sans ${placed(guard)}, c'est mat en ${last}.`,
      t`Garde cette pièce en place, ou défends la case ${last} une deuxième fois.`,
    ],
    siege: () => [
      t`${capital(his)} et ${helper} visent ton pion en ${last}. Seul ton roi le défend.`,
      t`Défends ce pion avec une pièce, ou chasse une des deux.`,
    ],
  }[type]();
  return { title, text, advice };
}

/** Pièces adverses à surveiller dans cette menace. */
export const attackersIn = ({ piece, helpers = [], front }) =>
  [piece, front, ...helpers].filter(Boolean).map(({ square }) => square);

export function dangerArrows({ type, piece, first, last, helpers, targets, target }) {
  const arrow = (from, to) => ({ from, to, role: 'danger' });
  const support = () => helpers.slice(0, 2).map(({ square }) => arrow(square, last));
  return {
    mate: () => [arrow(piece.square, last), ...support()],
    aim: () => [arrow(piece.square, first), arrow(first, last), ...support()],
    rank: () => [arrow(piece.square, first), arrow(first, last)],
    fork: () => [arrow(piece.square, first), ...targets.map(({ square }) => arrow(first, square))],
    take: () => [arrow(piece.square, target.square)],
    behind: () => [arrow(piece.square, target.square)],
    guard: () => [arrow(piece.square, last), ...support()],
    siege: () => [arrow(piece.square, last), ...support()],
  }[type]();
}
