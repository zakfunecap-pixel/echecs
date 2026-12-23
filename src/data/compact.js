// Forme courte de ce qui est enregistré : une analyse prend quatre fois moins de place, sans rien perdre.
//
// Une analyse est un texte, une position par virgule : « avis suite meilleur », par exemple « 35 mcFG » ou
// « #-3 mc ». Chaque case est une lettre, un coup en prend donc deux, plus « = » et la pièce pour une promotion.
// « meilleur » n'est écrit que s'il n'est pas le premier coup de la suite. « ! » : la partie est finie.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const squareToLetter = (square) => LETTERS[(square.charCodeAt(0) - 97) * 8 + Number(square[1]) - 1];
const letterToSquare = (letter) => {
  const n = LETTERS.indexOf(letter);
  return `${String.fromCharCode(97 + (n >> 3))}${(n % 8) + 1}`;
};

const packMove = (uci) =>
  squareToLetter(uci.slice(0, 2)) + squareToLetter(uci.slice(2, 4)) + (uci[4] ? `=${uci[4]}` : '');
const unpackMoves = (text = '') =>
  (text.match(/..(=.)?/g) || []).map(
    (move) => letterToSquare(move[0]) + letterToSquare(move[1]) + (move[3] || ''),
  );

const isMove = (uci) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci);

/** @param {import('../chess/analysis.js').Evaluation[]} evs */
function packEvaluations(evs) {
  return evs
    .map(({ cp, mate, best, pv, over }) => {
      const score = `${over ? '!' : ''}${mate == null ? cp : `#${mate}`}`;
      const moves = pv.filter(isMove);
      const isUsual = best === (moves[0] || '');
      return [score, moves.map(packMove).join(''), ...(isUsual || !isMove(best) ? [] : [packMove(best)])]
        .join(' ')
        .trim();
    })
    .join(',');
}

function unpackEvaluations(text) {
  return text.split(',').map((position) => {
    const [score, moves, other] = position.split(' ');
    const [, over, mate, value] = score.match(/^(!?)(#?)(-?\d+)$/);
    const pv = unpackMoves(moves);
    const best = other ? unpackMoves(other)[0] : pv[0] || '';
    return { [mate ? 'mate' : 'cp']: Number(value), best, pv, ...(over && { over: true }) };
  });
}

/** @param {{evs: object[]}} analysis */
export const packAnalysis = ({ evs }) => ({ court: packEvaluations(evs) });

/** Lit une analyse enregistrée, sous sa forme courte ou sous l'ancienne. Null si elle est illisible. */
export function unpackAnalysis(stored) {
  if (stored?.evs) return stored;
  try {
    return { evs: unpackEvaluations(stored.court) };
  } catch {
    return null; // la partie sera analysée de nouveau
  }
}

/** En-têtes que l'appli lit. Les autres (site, position finale, fuseau…) ne sont pas gardés. */
const HEADERS =
  /^(White|Black|Result|WhiteElo|BlackElo|TimeControl|Termination|EndDate|EndTime|UTCDate|UTCTime|Date|Link|ECO|ECOUrl|Variant|SetUp|FEN)$/;

/** Un PGN sans les en-têtes inutiles. */
export const trimPgn = (pgn) =>
  pgn.replace(/^\[(\w+) .*\]\n/gm, (line, name) => (HEADERS.test(name) ? line : ''));
