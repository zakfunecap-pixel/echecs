// Logique d'analyse, sans affichage : lecture des PGN, chances de gain, note et explication des coups.
import { Chess } from '../../vendor/chess.js';
import { capital, pieceOf, spoken } from './words.js';
import { t } from '../i18n.js';

/**
 * @typedef {object} Game Partie lue depuis un PGN.
 * @property {string} id identifiant (fin du lien chess.com, ou « p… » pour une partie sans lien)
 * @property {string} pgn
 * @property {string} url lien chess.com, ou ''
 * @property {number} end fin de la partie (ms)
 * @property {'w'|'b'} side camp de l'utilisateur
 * @property {'win'|'loss'|'draw'} outcome résultat pour l'utilisateur
 * @property {string} reason 'mat', 'abandon', 'temps', 'départ' ou ''
 * @property {string} opening nom de l'ouverture
 * @property {string} tc cadence affichée, par exemple « Blitz 5 min »
 * @property {string} opp adversaire
 *
 * @typedef {object} Evaluation Avis du moteur sur une position, TOUJOURS du point de vue des blancs.
 * @property {number} [cp] avantage en centièmes de pion
 * @property {number} [mate] mat en n coups (négatif : pour les noirs)
 * @property {string} best meilleur coup, par exemple « e2e4 »
 * @property {string[]} pv suite conseillée
 * @property {boolean} [over] la partie est finie dans cette position
 *
 * @typedef {object} Ply Un demi-coup : san, uci, from, to, before et after (FEN), color,
 *   n (numéro du coup), clock (secondes restantes) et spent (secondes utilisées).
 */

export const START_FEN = new Chess().fen();

// ---------- Matériel ----------

export const PIECE_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const PIECE_NAME = { p: t`un pion`, n: t`un cavalier`, b: t`un fou`, r: t`une tour`, q: t`la dame` };

/** Avantage matériel d'un camp, en points. */
export function materialBalance(fen, side) {
  let balance = 0;
  for (const char of fen.split(' ')[0]) {
    if (!/[a-z]/i.test(char)) continue;
    const isWhite = char === char.toUpperCase();
    balance += PIECE_VALUE[char.toLowerCase()] * (isWhite === (side === 'w') ? 1 : -1);
  }
  return balance;
}

/** Valeur des pièces des deux camps, sans les pions : sert à repérer la finale. */
function piecesTotal(fen) {
  let total = 0;
  for (const char of fen.split(' ')[0]) if (/[nbrq]/i.test(char)) total += PIECE_VALUE[char.toLowerCase()];
  return total;
}

/** Joue une suite de coups « e2e4 » et rend les coups détaillés. S'arrête au premier coup illégal. */
export function playLine(fen, uciMoves, max = 8) {
  const chess = new Chess(fen);
  const moves = [];
  for (const uci of uciMoves.slice(0, max)) {
    try {
      const n = chess.moveNumber();
      moves.push(Object.assign(chess.move(fromUci(uci)), { n }));
    } catch {
      break;
    }
  }
  return moves;
}

export const fromUci = (uci) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

/**
 * Matériel gagné par un camp au bout d'une variante.
 * On s'arrête sur une position calme : couper au milieu d'un échange fausserait le compte.
 */
export function netGain(fen, line, side) {
  let length = Math.min(5, line.length);
  while (length < line.length && line[length - 1]?.captured) length++;
  const endsOnCapture = length === line.length && length > 1 && line[length - 1].captured;
  if (endsOnCapture) length--;
  return length ? materialBalance(line[length - 1].after, side) - materialBalance(fen, side) : 0;
}

/**
 * Gain qui dure jusqu'au bout de la variante : le plus petit des gains aux positions calmes.
 * Sert aux textes, où il ne faut pas annoncer une pièce gagnée puis rendue deux coups plus loin.
 */
export function lastingGain(fen, line, side) {
  const start = materialBalance(fen, side);
  const gains = [netGain(fen, line, side)];
  line.forEach((move, i) => {
    const isCalm = i >= 4 && !move.captured && line[i + 1] && !line[i + 1].captured;
    if (isCalm) gains.push(materialBalance(move.after, side) - start);
  });
  const smallest = Math.min(...gains);
  const largest = Math.max(...gains);
  return smallest > 0 ? smallest : largest < 0 ? largest : 0;
}

// ---------- Textes ----------

function duration(seconds) {
  if (seconds < 60) return t`${Math.round(seconds)} s`;
  const rest = Math.floor(seconds % 60);
  const minutes = Math.floor(seconds / 60);
  return rest ? t`${minutes} min ${rest} s` : t`${minutes} min`;
}

export function describeMaterial(points) {
  if (points >= 8) return t`la dame ou l'équivalent`;
  if (points >= 5) return t`l'équivalent d'une tour`;
  if (points >= 3) return t`l'équivalent d'une pièce`;
  return t`du matériel (${points} pions)`;
}

// ---------- Lecture des PGN ----------

function pgnHeader(pgn, name) {
  return (pgn.match(new RegExp(`^\\[${name} "(.*)"\\]`, 'm')) || [])[1] || '';
}

/** « 180+2 » devient « Blitz 3+2 ». */
function describeTimeControl(value) {
  if (!value) return '';
  if (value.includes('/')) return 'Différé';
  const [base, increment = 0] = value.split('+').map(Number);
  const estimate = base + 40 * increment;
  const family = estimate < 180 ? 'Bullet' : estimate < 600 ? 'Blitz' : 'Rapide';
  const minutes = base % 60 ? `${base} s` : `${base / 60}${increment ? '' : ' min'}`;
  return `${family} ${minutes}${increment ? `+${increment}` : ''}`;
}

function describeEnding(termination) {
  if (/checkmate/i.test(termination)) return 'mat';
  if (/resign/i.test(termination)) return 'abandon';
  if (/on time/i.test(termination)) return 'temps';
  if (/abandon/i.test(termination)) return 'départ';
  return '';
}

function outcomeFor(side, result) {
  if (result === '1-0') return side === 'w' ? 'win' : 'loss';
  if (result === '0-1') return side === 'b' ? 'win' : 'loss';
  return 'draw';
}

/** Identifiant stable d'une partie sans lien. */
function hashOf(text) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return `p${hash}`;
}

/**
 * Lit les informations d'une partie chess.com.
 * @returns {Game|null} null pour une variante, une position de départ spéciale ou un PGN incomplet
 */
export function parseGame(pgn, username) {
  const header = (name) => pgnHeader(pgn, name);
  const variant = header('Variant');
  if ((variant && !/^standard$/i.test(variant)) || header('SetUp') === '1') return null;
  const white = header('White');
  const black = header('Black');
  if (!white || !black) return null;

  const side = black.toLowerCase() === username.toLowerCase() ? 'b' : 'w';
  const url = header('Link');
  const date = (header('EndDate') || header('UTCDate') || header('Date')).replaceAll('.', '-');
  const time = (header('EndTime') || header('UTCTime') || '00:00:00').slice(0, 8);
  const timeControl = header('TimeControl');
  // « …/openings/Italian-Game-3...Nd4 » : on garde le nom, sans les coups.
  const opening = decodeURIComponent(header('ECOUrl').split('/openings/')[1] || '')
    .replace(/-?\.\.\..*$|-\d+\..*$/, '')
    .replaceAll('-', ' ')
    .replace(/^Undefined$/, t`Début inhabituel`); // chess.com n'a pas de nom pour 1. h3, par exemple
  const [wr, br] = [header('WhiteElo'), header('BlackElo')];

  return {
    id: (url.match(/([\w-]+)\/?$/) || [])[1] || hashOf(pgn),
    pgn,
    url,
    end: Date.parse(`${date}T${time}Z`) || 0,
    side,
    outcome: outcomeFor(side, header('Result')),
    reason: describeEnding(header('Termination')),
    opening: opening || header('ECO'),
    tc: describeTimeControl(timeControl),
    inc: +(timeControl.split('+')[1] || 0),
    white,
    black,
    wr,
    br,
    opp: side === 'w' ? black : white,
    oppElo: side === 'w' ? br : wr,
    me: side === 'w' ? white : black,
  };
}

/** Lit un texte collé : réponse JSON de chess.com, ou un ou plusieurs PGN. */
export function readPaste(text, username) {
  let pgns;
  try {
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    pgns = (json.games || [json])
      .filter((game) => game.pgn && (!game.rules || game.rules === 'chess'))
      .map((game) => game.pgn);
  } catch {
    pgns = text
      .replace(/\r/g, '')
      .split(/(?=^\[Event )/m)
      .filter((part) => /^\[White "/m.test(part));
  }
  const games = [];
  for (const pgn of pgns) {
    try {
      const game = parseGame(pgn.trim(), username);
      if (!game) continue;
      plies(game); // vérifie que les coups sont lisibles
      games.push(game);
    } catch {
      // PGN illisible : on passe au suivant.
    }
  }
  return games;
}

const pliesOf = new WeakMap(); // relire un PGN prend plusieurs millisecondes sur un téléphone

/** @returns {Ply[]} tous les demi-coups d'une partie. Ne pas modifier le tableau : il est gardé en mémoire. */
export function plies(game) {
  if (!pliesOf.has(game)) pliesOf.set(game, readPlies(game));
  return pliesOf.get(game);
}

function readPlies(game) {
  const chess = new Chess();
  chess.loadPgn(game.pgn);
  const history = chess.history({ verbose: true });
  const clocks = [...game.pgn.matchAll(/%clk\s+(\d+):(\d+):([\d.]+)/g)].map(
    ([, hours, minutes, seconds]) => hours * 3600 + minutes * 60 + +seconds,
  );
  const timed = clocks.length === history.length;
  return history.map((move, i) => ({
    san: move.san,
    uci: move.lan,
    from: move.from,
    to: move.to,
    before: move.before,
    after: move.after,
    color: move.color,
    n: +move.before.split(' ')[5],
    clock: timed ? clocks[i] : null,
    spent: timed && i > 1 ? Math.max(0, clocks[i - 2] - clocks[i] + game.inc) : null,
  }));
}

/** Positions à donner au moteur, avec l'évaluation déjà connue de la dernière si la partie y est finie. */
export function positionsOf(moves) {
  const fens = [moves[0]?.before || START_FEN, ...moves.map((move) => move.after)];
  return { fens, end: finalEvaluation(fens.at(-1)) };
}

/** Évaluation d'une position terminée (mat ou nulle), sinon null : le moteur n'a plus rien à dire. */
export function finalEvaluation(fen) {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return { mate: chess.turn() === 'w' ? -1 : 1 };
  if (chess.isStalemate() || chess.isInsufficientMaterial()) return { cp: 0 };
  return null;
}

// ---------- Chances de gain ----------

/** Chances de gain des blancs (0 à 100), avec la formule publiée par Lichess. */
export function whiteChances(evaluation) {
  if (evaluation.mate != null) return evaluation.mate > 0 ? 100 : 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * evaluation.cp)) - 1);
}

export const chancesFor = (evaluation, side) =>
  side === 'w' ? whiteChances(evaluation) : 100 - whiteChances(evaluation);

export const matesFor = (evaluation, side) =>
  evaluation.mate != null && evaluation.mate > 0 === (side === 'w');
export const matesAgainst = (evaluation, side) =>
  evaluation.mate != null && evaluation.mate > 0 !== (side === 'w');

// ---------- Note d'un coup ----------

/** Points de chances perdus à partir desquels un coup change de catégorie. */
export function kindOf(drop, isBest) {
  if (isBest || drop < 2) return 'best';
  if (drop < 5) return 'ok';
  if (drop < 10) return 'inacc';
  if (drop < 20) return 'mistake';
  return 'blunder';
}

/** Ce que coûte un coup, sans l'expliquer : bien plus rapide quand il faut parcourir des centaines de parties. */
export function measure({ color, uci }, before, after) {
  const w0 = chancesFor(before, color);
  const w1 = chancesFor(after, color);
  const drop = Math.max(0, w0 - w1);
  return { w0, w1, drop, kind: kindOf(drop, before.best === uci) };
}

/**
 * Note un coup d'après l'avis du moteur avant et après.
 * @param {Ply & {mine: boolean}} move
 * @returns {object} le coup, avec w0 et w1 (chances avant et après), drop (perte), kind et, pour un coup faible,
 *   text (explication), blame (la même sans le meilleur coup) et hint (sans rien qui donne la solution)
 */
export function gradeMove(move, before, after) {
  const graded = { ...move, ...measure(move, before, after) };
  const { kind } = graded;
  if (kind === 'inacc' || isError(graded)) Object.assign(graded, explain(graded, before, after));
  return graded;
}

export const isError = (move) => move.kind === 'mistake' || move.kind === 'blunder';

/** Phrases qui disent ce que le coup fait perdre ou manquer. */
function explain(move, before, after) {
  const side = move.color;
  const bestLine = playLine(move.before, before.pv, 10);
  const replies = playLine(move.after, after.pv, 10);
  const best = spoken(bestLine[0]?.san);
  const reply = replies[0];
  const missed = []; // ce qu'il fallait voir : ces phrases donnent la solution
  const sentences = [];
  let hint = '';

  if (matesFor(before, side) && !matesFor(after, side)) {
    const count = Math.abs(before.mate);
    missed.push(
      move.mine
        ? t`Tu avais un mat en ${count} avec ${best}.`
        : t`Ton adversaire avait un mat en ${count} avec ${best}.`,
    );
    hint = t`Tu avais un mat, et ce coup le laisse passer.`;
  }

  if (matesAgainst(after, side) && !matesAgainst(before, side)) {
    sentences.push(
      t`Ce coup permet un mat en ${Math.abs(after.mate)}, en commençant par ${spoken(reply?.san)}.`,
    );
  } else if (reply) {
    const lost = -lastingGain(move.after, replies, side);
    const taken = materialBalance(move.after, side) - materialBalance(move.before, side);
    if (lost - taken >= 2) {
      const value = PIECE_VALUE[reply.captured] || 0;
      const losesPiece = value >= 3 && lost >= value - 1;
      const [answer, loss] = [spoken(reply.san), describeMaterial(lost - taken)];
      sentences.push(
        losesPiece
          ? t`Ce coup laisse prendre ${PIECE_NAME[reply.captured]} en ${reply.to} par ${pieceOf(reply.san)}.`
          : move.mine
            ? t`Après ${answer}, tu perds ${loss}.`
            : t`Après ${answer}, ton adversaire perd ${loss}.`,
      );
    }
  }

  if (!matesFor(before, side)) {
    const gain = lastingGain(move.before, bestLine, side);
    if (gain >= 2) {
      missed.push(t`${capital(best)} gagnait ${describeMaterial(gain)}.`);
      hint = t`Tu pouvais gagner du matériel, et ce coup laisse passer l’occasion.`;
    }
  }

  const hasMate = matesFor(before, side); // le mat manqué se dit d'abord, le gain manqué à la fin
  if (!sentences.length && !missed.length) {
    const whose = move.mine ? t`tes` : t`ses`;
    const answer = reply ? t`, la meilleure réponse étant ${spoken(reply.san)}` : '';
    sentences.push(
      t`Pas de perte immédiate, mais la position se dégrade : ${whose} chances passent de ${Math.round(move.w0)} % à ${Math.round(move.w1)} %${answer}.`,
    );
  }
  const blame = (hasMate ? [...missed, ...sentences] : [...sentences, ...missed]).join(' ');
  const text = best && !blame.includes(best) ? `${blame} ${t`Le meilleur coup était ${best}.`}` : blame;
  return { text, blame, hint: sentences.join(' ') || hint || t`Il y a mieux.` };
}

// ---------- Bilan d'une partie ----------

/** Précision d'un coup (0 à 100), avec la formule publiée par Lichess. */
const accuracyOf = (drop) => Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669));

export const isEndgame = (fen) => piecesTotal(fen) <= 26;

const PHASE_NAME = { ouverture: t`ouverture`, 'milieu de jeu': t`milieu de jeu`, finale: t`finale` };

function phaseOf(move) {
  if (move.n <= 10) return 'ouverture';
  return isEndgame(move.before) ? 'finale' : 'milieu de jeu';
}

const reviews = new WeakMap(); // par analyse : plusieurs écrans relisent les mêmes parties

/**
 * Analyse complète d'une partie, gardée en mémoire : la refaire pour 60 parties bloquerait l'écran.
 * @param {Game} game
 * @param {Ply[]} moves
 * @param {Evaluation[]} evs une évaluation par position, départ compris
 */
export function review(game, moves, evs) {
  const known = reviews.get(evs);
  if (known?.game === game) return known.report;
  const report = reviewNow(game, moves, evs);
  reviews.set(evs, { game, report });
  return report;
}

function reviewNow(game, moves, evs) {
  const graded = moves.map((move, i) => ({
    ...gradeMove({ ...move, mine: move.color === game.side }, evs[i], evs[i + 1]),
    i,
    phase: phaseOf(move),
  }));
  const errors = graded.filter((move) => move.mine && isError(move));
  const accuracy = (side) => {
    const list = graded.filter((move) => move.color === side);
    return list.length ? Math.round(average(list, (move) => accuracyOf(move.drop))) : 0;
  };
  const key = keyMoment(game, errors);
  return {
    moves: graded,
    errors,
    key,
    accuracy: accuracy(game.side),
    opponentAccuracy: accuracy(game.side === 'w' ? 'b' : 'w'),
    why: explainResult(game, graded, errors, key, evs),
  };
}

const average = (list, value) => list.reduce((sum, item) => sum + value(item), 0) / list.length;

/** Le tournant : dernière erreur qui fait basculer une partie perdue, sinon la plus grosse erreur. */
function keyMoment(game, errors) {
  if (game.outcome === 'loss') {
    const turning = errors.filter((move) => move.w0 >= 45 && move.w1 < 40).pop();
    if (turning) return turning;
  }
  return [...errors].sort((a, b) => b.drop - a.drop)[0] || null;
}

function explainEnding(game, chances) {
  const rounded = Math.round(chances);
  switch (game.reason) {
    case 'temps':
      return chances >= 40
        ? t`C'est la pendule qui t'a fait perdre : la position finale restait jouable (${rounded} % de chances).`
        : t`Tu as perdu au temps, mais ta position était déjà mauvaise.`;
    case 'mat':
      return t`Tu as été mis en échec et mat.`;
    case 'abandon':
      return chances >= 35
        ? t`Tu as abandonné alors que la position restait défendable (${rounded} % de chances).`
        : t`Tu as abandonné dans une position perdante.`;
    case 'départ':
      return t`Tu as quitté la partie.`;
    default:
      return '';
  }
}

/** @returns {string[]} les phrases de « Pourquoi tu as perdu » */
function explainResult(game, moves, errors, key, evs) {
  const lost = game.outcome === 'loss';
  const sentences = [];
  if (lost) sentences.push(explainEnding(game, chancesFor(evs.at(-1), game.side)));

  if (key) {
    sentences.push(
      t`${lost ? t`Le tournant` : t`Ta plus grosse erreur`}, au coup ${key.n} : ${spoken(key.san)}. Tes chances passent de ${Math.round(key.w0)} % à ${Math.round(key.w1)} %. ${key.text}`,
    );
  } else {
    sentences.push(
      lost
        ? t`Aucune grosse erreur isolée : ton adversaire a pris l'avantage petit à petit.`
        : t`Tu n'as fait aucune grosse erreur.`,
    );
  }

  const lastWinning = moves.filter((move) => move.mine && move.w0 >= 85).pop();
  if (lost && lastWinning && lastWinning !== key) {
    sentences.push(t`Tu avais pourtant une position gagnante, encore au coup ${lastWinning.n}.`);
  }
  if (errors.length > 1) sentences.push(explainPhase(errors));
  sentences.push(explainTime(errors));
  return sentences.filter(Boolean);
}

function explainPhase(errors) {
  const counts = {};
  for (const { phase } of errors) counts[phase] = (counts[phase] || 0) + 1;
  const [phase, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (count === errors.length)
    return t`Tes ${count} erreurs sont toutes dans la même phase : ${PHASE_NAME[phase]}.`;
  return t`Sur tes ${errors.length} erreurs, ${count} ${count > 1 ? 'sont' : 'est'} dans la phase : ${PHASE_NAME[phase]}.`;
}

function explainTime(errors) {
  const timed = errors.filter((move) => move.spent != null);
  if (!timed.length) return '';
  const spent = average(timed, (move) => move.spent);
  const left = average(timed, (move) => move.clock);
  if (left < 30) {
    return t`Tu étais en manque de temps sur ces coups : il te restait ${duration(left)} en moyenne.`;
  }
  if (spent < 6 && left > 60) {
    return t`Tu as joué ces erreurs vite, en ${duration(spent)} en moyenne, alors qu'il te restait ${duration(left)}.`;
  }
  return '';
}
