// Les coups en toutes lettres. L'utilisateur ne lit pas la notation « Txd4 » : à l'écran, un coup est
// dit comme à voix haute (« tour prend d4 »), et montré par une flèche ou une petite pièce.
import { isArabic, t } from '../i18n.js';

const PIECES = { K: t`roi`, Q: t`dame`, R: t`tour`, B: t`fou`, N: t`cavalier` };
const PAWN = t`pion`;
const FRENCH = { R: 'K', D: 'Q', T: 'R', F: 'B', C: 'N' };

/** Nom d'une pièce d'après sa lettre anglaise. */
export const pieceName = (letter) => PIECES[letter] || PAWN;

/** « Rxd4+ » : « tour prend d4 ». Le mat est dit, l'échec se voit sur l'échiquier. */
export function spoken(san) {
  if (!san) return '';
  if (san.startsWith('O-O')) return san.startsWith('O-O-O') ? t`grand roque` : t`petit roque`;
  const [, piece, takes, square, promotion] = san.match(
    /^([KQRBN]?)[a-h]?[1-8]?(x?)([a-h][1-8])(?:=([QRBN]))?/,
  );
  // En arabe, la dame et la tour sont féminines, et une pièce « va vers » sa case.
  const feminine = /[QR]/.test(piece);
  const verb = takes ? (isArabic && feminine ? 'تأخذ' : t`prend`) : isArabic ? 'إلى' : '';
  return [
    pieceName(piece),
    verb,
    square,
    promotion && t`et devient ${PIECES[promotion]}`,
    san.endsWith('#') && t`mat`,
  ]
    .filter(Boolean)
    .join(' ');
}

export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** « 14. Dame c7 », pour les titres et les listes. */
export const moveLabel = (move) => `${move.n}. ${capital(spoken(move.san))}`;

/** Pièce qui joue le coup : « la tour ». */
export const pieceOf = (san) => {
  if (san.startsWith('O')) return t`le roi`;
  return /^[QR]/.test(san) ? t`la ${pieceName(san[0])}` : t`le ${pieceName(san[0])}`;
};

/**
 * Remplace la notation française dans un texte écrit à l'avance :
 * « les noirs clouent par …Fb4 » devient « les noirs clouent par fou b4 ».
 */
export const readable = (text) =>
  text
    .replace(
      /(?:\d+\. ?|\d*…)?(?<![\p{L}\d])([RDTFC])([a-h]?[1-8]?x?[a-h][1-8](?:=[DTFC])?)[+#]?/gu,
      (_, piece, rest) => spoken(FRENCH[piece] + rest),
    )
    .replace(/(?:\d*…|\d+\. )((?:[a-h]x)?[a-h][1-8])\+?/g, (_, move) => spoken(move))
    .replace(/(?<![\p{L}\d])([a-h]x[a-h][1-8])\+?/gu, (_, move) => spoken(move));

/** Texte et couleur de chaque note de coup, signe d'usage dans la liste des coups, et pastille sur l'échiquier. */
export const KIND = {
  best: { text: t`Très bon coup`, color: 'good', mark: '', badge: '★' },
  ok: { text: t`Bon coup`, color: 'good', mark: '', badge: '✓' },
  inacc: { text: t`Imprécision`, color: 'mid', mark: '?!', badge: '?!' },
  mistake: { text: t`Erreur`, color: 'bad', mark: '?', badge: '?' },
  blunder: { text: t`Gaffe`, color: 'bad', mark: '??', badge: '??' },
};
