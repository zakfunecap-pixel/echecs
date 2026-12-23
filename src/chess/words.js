// Les coups en toutes lettres. L'utilisateur ne lit pas la notation « Txd4 » : à l'écran, un coup est
// dit comme à voix haute (« tour prend d4 »), et montré par une flèche ou une petite pièce.
import { t } from '../i18n.js';

const PIECES = { K: 'roi', Q: 'dame', R: 'tour', B: 'fou', N: 'cavalier' };
const FRENCH = { R: 'K', D: 'Q', T: 'R', F: 'B', C: 'N' };

/** « Rxd4+ » : « tour prend d4 ». Le mat est dit, l'échec se voit sur l'échiquier. */
export function spoken(san) {
  if (!san) return '';
  if (san.startsWith('O-O')) return san.startsWith('O-O-O') ? 'grand roque' : 'petit roque';
  const [, piece, takes, square, promotion] = san.match(
    /^([KQRBN]?)[a-h]?[1-8]?(x?)([a-h][1-8])(?:=([QRBN]))?/,
  );
  return [
    PIECES[piece] || 'pion',
    takes && 'prend',
    square,
    promotion && `et devient ${PIECES[promotion]}`,
    san.endsWith('#') && 'mat',
  ]
    .filter(Boolean)
    .join(' ');
}

export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** « 14. Dame c7 », pour les titres et les listes. */
export const moveLabel = (move) => `${move.n}. ${capital(spoken(move.san))}`;

/** Pièce qui joue le coup : « la tour ». */
export const pieceOf = (san) => {
  const name = /^[QR]/.test(san) ? `la ${PIECES[san[0]]}` : `le ${PIECES[san[0]] || 'pion'}`;
  return san.startsWith('O') ? 'le roi' : name;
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

/** Texte et couleur de chaque note de coup, et signe d'usage dans la liste des coups. */
export const KIND = {
  best: { text: t`Très bon coup`, color: 'good', mark: '' },
  ok: { text: t`Bon coup`, color: 'good', mark: '' },
  inacc: { text: t`Imprécision`, color: 'mid', mark: '?!' },
  mistake: { text: t`Erreur`, color: 'bad', mark: '?' },
  blunder: { text: t`Gaffe`, color: 'bad', mark: '??' },
};
