// Types de grosses erreurs, et ouvertures conseillées pour chacun.
// Les associations sont un jugement d'entraîneur, pas un résultat mesuré.
import { Chess } from '../../vendor/chess.js';
import { matesAgainst, matesFor, materialBalance, netGain, PIECE_VALUE, playLine } from './analysis.js';
import { t } from '../i18n.js';

/** Trait donné à l'autre camp : montre ce que l'adversaire menaçait déjà. */
function passMove(fen) {
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  return parts.join(' ');
}

function canCapture(fen, square) {
  try {
    return new Chess(fen).moves({ verbose: true }).some((move) => move.to === square && move.captured);
  } catch {
    return false; // position impossible une fois le trait passé
  }
}

/**
 * Type d'une grosse erreur. Les règles s'appliquent dans l'ordre, la première qui convient gagne.
 * @param {object} move coup noté par gradeMove
 * @param {import('./analysis.js').Evaluation} before avis du moteur avant le coup
 * @param {import('./analysis.js').Evaluation} after avis du moteur après le coup
 */
export function classify(move, before, after) {
  const side = move.color;
  if (matesAgainst(after, side) && !matesAgainst(before, side)) return 'mat';
  if (matesFor(before, side) && !matesFor(after, side)) return 'occasion';

  const replies = playLine(move.after, after.pv, 10);
  const taken = materialBalance(move.after, side) - materialBalance(move.before, side);
  const lost = -netGain(move.after, replies, side) - taken;
  if (lost >= 2) {
    const reply = replies[0];
    if (!(PIECE_VALUE[reply.captured] >= 3)) return 'tactique';
    if (reply.to === move.to) return 'piece_mal_posee';
    return canCapture(passMove(move.before), reply.to) ? 'menace_ignoree' : 'piece_decouverte';
  }
  return netGain(move.before, playLine(move.before, before.pv, 10), side) >= 2 ? 'occasion' : 'position';
}

/** Groupe affiché : les trois façons de perdre une pièce comptent ensemble. */
export const GROUP_OF = {
  piece_mal_posee: 'pieces',
  menace_ignoree: 'pieces',
  piece_decouverte: 'pieces',
  tactique: 'tactique',
  mat: 'mat',
  occasion: 'occasion',
  position: 'position',
};

export const GROUP_NAME = {
  pieces: t`Pièces laissées en prise`,
  tactique: t`Tactiques non vues`,
  mat: t`Mats non vus contre ton roi`,
  occasion: t`Occasions manquées`,
  position: t`Autres erreurs de position`,
};

/** Ce qu'il faut comprendre de chaque type d'erreur. */
export const GROUP_HELP = {
  pieces: t`Une pièce est partie sur une case attaquée, a été laissée attaquée, ou a perdu sa défense. Avant chaque coup, regarde ce que ton adversaire peut prendre.`,
  tactique: t`Ton coup a permis une combinaison : fourchette, clouage, échec suivi d'une prise. Avant chaque coup, cherche les échecs et les prises de ton adversaire.`,
  mat: t`Ton coup a permis un mat forcé. Dès que la dame adverse approche de ton roi, compte ses cases de fuite.`,
  occasion: t`Tu pouvais gagner du matériel ou mater, et tu as joué autre chose. Avant de suivre ton plan, regarde tous les échecs et toutes les prises.`,
  position: t`Ta position s'est nettement dégradée sans perte immédiate : mauvais échange, roi affaibli, pièce passive. Le détail est dans chaque partie.`,
};

/** Détail affiché dans un groupe qui en réunit plusieurs. */
export const TYPE_NAME = {
  piece_mal_posee: t`posée sur une case attaquée`,
  menace_ignoree: t`déjà attaquée, laissée sur place`,
  piece_decouverte: t`privée de sa défense`,
};

/** Ouvertures (voir openings.js) à apprendre selon le groupe d'erreurs dominant. */
export const ADVICE = {
  pieces: {
    white: 'gambit-dame',
    black: 'caro-kann',
    why: t`Dans ces ouvertures, tes pièces sortent une par une et des pions les défendent : elles traînent moins sans protection.`,
  },
  tactique: {
    white: 'londres',
    black: 'caro-kann',
    why: t`Le centre reste solide et peu de lignes s'ouvrent tôt : tu as moins de coups tactiques à surveiller en début de partie.`,
  },
  mat: {
    white: 'londres',
    black: 'e5',
    why: t`Tu roques vite et un cavalier garde ton roi : les attaques de mat arrivent plus tard.`,
  },
  occasion: {
    white: 'italienne',
    black: 'e5',
    why: t`Le jeu est ouvert et les combinaisons arrivent souvent : tu t'entraînes à repérer les coups gagnants.`,
  },
};

/**
 * Groupe d'erreurs le plus fréquent.
 * Le conseil précédent reste tant qu'un autre groupe ne le dépasse pas de 20 %, pour ne pas changer
 * d'ouverture à chaque visite. « position » est un fourre-tout : il n'entre pas dans le classement.
 */
export function adviceFor(counts, previous) {
  const ranked = Object.entries(counts)
    .filter(([group]) => ADVICE[group])
    .sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return null;
  const [top, topCount] = ranked[0];
  return counts[previous] && ADVICE[previous] && topCount < 1.2 * counts[previous] ? previous : top;
}
