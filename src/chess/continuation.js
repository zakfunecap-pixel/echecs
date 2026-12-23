// Lecture d'une variante coup par coup, prolongée par les meilleurs coups du moteur.
//
// Les coups sont seulement lus ici. Pour en jouer, voir explore.js.
import { finalEvaluation, playLine, START_FEN } from './analysis.js';
import { evaluate } from './engine.js';
import { describeMove } from './lines.js';
import { positionKey } from './openings.js';
import { savedSuite } from './suites.js';
import { t } from '../i18n.js';

const MAX_SUITE = 40;
const SURE_MOVES = 4; // au-delà, la fin d'une suite du moteur est moins fiable : on relance la recherche

/**
 * @param {object} options
 * @param {string} [options.fen] position de départ
 * @param {object[]} [options.moves] coups déjà connus, avec leur commentaire (voir parseLine)
 * @param {string[]} [options.pv] suite déjà calculée par le moteur après ces coups
 * @param {'w'|'b'} options.side camp de l'utilisateur
 * @param {() => void} options.onChange appelé à chaque changement à afficher
 */
export function createContinuation({ fen = START_FEN, moves: known = [], pv = null, side, onChange }) {
  const moves = [...known];
  let busy = false;
  let error = '';
  let index = 0;

  const last = () => moves[index - 1];

  const line = {
    get last() {
      return last();
    },
    get fen() {
      return last()?.after || fen;
    },
    /** Coup suivant s'il est déjà connu, pour la flèche. */
    get upcoming() {
      return moves[index];
    },
    get index() {
      return index;
    },
    /** Nombre de coups déjà connus : ⏭ s'arrête là, ▶ peut demander la suite au moteur. */
    get count() {
      return index < known.length ? known.length : moves.length;
    },
    get busy() {
      return busy;
    },
    get error() {
      return error;
    },
    /** Le coup affiché vient-il du moteur, et non de la leçon ? */
    get isBeyond() {
      return index > known.length;
    },
    /** Au bout de la leçon : le prochain coup viendra du moteur. */
    get isAtEnd() {
      return index === known.length;
    },
    /** Partie finie, ou troisième passage par la même position : le moteur tournerait en rond. */
    get isOver() {
      const key = positionKey(line.fen);
      const seen = moves.slice(0, index).filter(({ after }) => positionKey(after) === key);
      return Boolean(finalEvaluation(line.fen)) || seen.length > 2;
    },
    get moves() {
      return moves;
    },
    note,
    next,
    goTo,
  };

  /** Explication du coup affiché. */
  function note() {
    const move = last();
    if (!move) return '';
    if (move.note) return move.note;
    const deed = describeMove(move, moves[index - 2]);
    return move.color === side ? t`Ton coup ${deed}.` : t`Sa réponse ${deed}.`;
  }

  async function extend() {
    const position = line.fen;
    const start = pv?.length && moves.length === known.length ? pv : null;
    const uci = (await savedSuite(position)) || (start || (await evaluate(position)).pv).slice(0, SURE_MOVES);
    moves.push(...playLine(position, uci, MAX_SUITE));
  }

  async function next() {
    if (busy || line.isOver) return;
    if (index === moves.length) {
      busy = true;
      error = '';
      onChange();
      try {
        await extend();
      } catch (reason) {
        error = t`Le moteur ne répond pas (${reason.message}).`;
      }
      busy = false;
    }
    index = Math.min(moves.length, index + 1);
    onChange();
  }

  function goTo(target) {
    if (busy) return;
    index = Math.max(0, Math.min(moves.length, target));
    onChange();
  }

  return line;
}
