// Essai de coups à partir d'une position : l'utilisateur joue et chaque coup est noté, ou le moteur
// déroule la meilleure suite. Les deux se mélangent librement dans une seule ligne de coups.
import { Chess } from '../../vendor/chess.js';
import { PACE } from '../config.js';
import { finalEvaluation, fromUci, gradeMove } from './analysis.js';
import { evaluate } from './engine.js';

const REPLY_DELAY = 650; // ms, pour laisser le temps de lire l'avis
const MAX_AUTO = 16; // coups déroulés d'affilée ; un nouvel appui continue

const evaluateFen = async (fen) => {
  const known = finalEvaluation(fen);
  return known ? { ...known, over: true, best: '', pv: [] } : evaluate(fen);
};

const wait = (delay) => new Promise((resolve) => setTimeout(resolve, delay));

/**
 * Un coup de la ligne : ceux de chess.js, avec { uci, n, mine } et
 *   by    'user' (joué par l'utilisateur), 'reply' (réponse à son coup) ou 'line' (ligne de l'ordinateur)
 *   kind, text, w0, w1, best   note du coup, pour ceux de l'utilisateur, une fois le moteur passé
 *
 * @param {string} start position de départ
 * @param {'w'|'b'} side camp de l'utilisateur
 * @param {() => void} onChange appelé à chaque changement à afficher
 * @param {object} [options]
 * @param {string} [options.title] ce que montre la ligne de l'ordinateur ; elle est alors chargée d'avance
 * @param {object} [options.evaluation] avis déjà connu sur la position de départ
 */
export function createExploration(start, side, onChange, { title = '', evaluation = null } = {}) {
  const evaluations = new Map(evaluation ? [[start, evaluation]] : []); // par FEN
  let steps = [];
  let index = 0; // coups joués à l'endroit affiché
  let saved = null; // ligne de l'ordinateur quittée pour essayer autre chose : { steps, index }
  let status = ''; // '', 'grading' (note un coup), 'reply' (l'ordinateur répond), 'line' (la suite se déroule), 'step'
  let error = '';
  let autoReply = true;
  let token = 0; // change à chaque action : une réponse du moteur devenue inutile est ignorée

  const fen = () => (index ? steps[index - 1].after : start);
  const turn = () => fen().split(' ')[1];
  const isOver = () => Boolean(finalEvaluation(fen()));

  async function evaluationOf(position) {
    if (!evaluations.has(position)) evaluations.set(position, await evaluateFen(position));
    return evaluations.get(position);
  }

  /** Joue un coup à l'endroit affiché. Les coups qui suivaient sont oubliés. */
  function add(move, by) {
    const played = new Chess(fen()).move(move);
    const n = +played.before.split(' ')[5];
    const step = Object.assign(played, { uci: played.lan, n, mine: played.color === side, by });
    steps = [...steps.slice(0, index), step];
    index++;
    return step;
  }

  /** Commence une action, en arrêtant la précédente. */
  function begin(next) {
    status = next;
    error = '';
    return ++token;
  }

  function end(my) {
    if (my !== token) return;
    status = '';
    onChange();
  }

  function fail(my, reason) {
    if (my === token) error = `Le moteur ne répond pas (${reason.message}).`;
    end(my);
  }

  /**
   * Coup de l'utilisateur : noté, puis le moteur répond si c'est au tour de l'adversaire.
   * @returns le coup, avec sa note si le moteur a répondu
   */
  async function play(move) {
    const isOnLine = [steps[index - 1], steps[index]].some((step) => step?.by === 'line');
    if (isOnLine) saved = { steps, index };
    const step = add(move, 'user');
    const my = begin('grading');
    onChange();
    try {
      const before = await evaluationOf(step.before);
      const after = await evaluationOf(step.after);
      Object.assign(step, gradeMove(step, before, after), { best: before.best });
      if (my !== token) onChange(); // l'utilisateur est déjà ailleurs, mais la note reste
      end(my);
      if (my === token) reply();
    } catch (reason) {
      fail(my, reason);
    }
    return step;
  }

  /** Fait jouer l'adversaire, si c'est à lui et si la réponse automatique est active. */
  async function reply(by = 'reply') {
    if (!autoReply || index < steps.length || turn() === side || isOver()) return;
    const my = begin('reply');
    onChange();
    try {
      const [{ best }] = await Promise.all([evaluationOf(fen()), wait(REPLY_DELAY)]);
      if (my !== token) return;
      add(fromUci(best), by);
      evaluationOf(fen()).then(onChange, () => {}); // pour la barre, et pour noter plus vite le coup suivant
      end(my);
    } catch (reason) {
      fail(my, reason);
    }
  }

  /** Avance d'un coup dans la ligne de l'ordinateur, en le cherchant s'il n'est pas encore connu. */
  async function advance(my) {
    if (steps[index]?.by === 'line') index++;
    else {
      const { best } = await evaluationOf(fen());
      if (my !== token) return;
      add(fromUci(best), 'line');
    }
    evaluationOf(fen()).then(onChange, () => {});
    onChange();
  }

  /** Déroule les meilleurs coups des deux camps, à partir de l'endroit affiché. */
  async function playLine() {
    const my = begin('line');
    onChange();
    try {
      for (let count = 0; count < MAX_AUTO && my === token && !isOver(); count++) {
        const pace = wait(PACE);
        await advance(my);
        await pace;
      }
      end(my);
    } catch (reason) {
      fail(my, reason);
    }
  }

  /** ▶ : le coup suivant s'il existe, sinon le meilleur coup du moteur. */
  async function next() {
    if (index < steps.length) return goTo(index + 1);
    if (isOver() || status === 'step') return;
    const my = begin('step');
    onChange();
    try {
      await advance(my);
      end(my);
    } catch (reason) {
      fail(my, reason);
    }
  }

  function goTo(target) {
    begin('');
    index = Math.max(0, Math.min(steps.length, target));
    onChange();
  }

  /** Arrête la suite. Si c'était à l'adversaire, il finit son coup : l'utilisateur peut jouer. */
  function pause() {
    begin('');
    onChange();
    reply('line');
  }

  /** Reprend le dernier coup de l'utilisateur, et la réponse qui l'a suivi. */
  function undo() {
    begin('');
    do index = Math.max(0, index - 1);
    while (index && autoReply && turn() !== side);
    steps = steps.slice(0, index);
    onChange();
    reply();
  }

  /** Revient à la ligne de l'ordinateur, là où l'utilisateur l'avait quittée. */
  function backToLine() {
    begin('');
    ({ steps, index } = saved);
    saved = null;
    onChange();
  }

  function toggleAutoReply() {
    autoReply = !autoReply;
    begin('');
    onChange();
    reply();
  }

  // La suite déjà connue est là dès le départ : on peut la lire en entier et y sauter.
  if (title && evaluation) {
    for (const uci of evaluation.pv) add(fromUci(uci), 'line');
    index = 0;
  }

  // Évalue la position de départ tout de suite : la barre est juste et le premier avis vient plus vite.
  evaluationOf(start).then(onChange, () => {});

  return {
    side,
    title,
    get steps() {
      return steps;
    },
    get index() {
      return index;
    },
    get fen() {
      return fen();
    },
    get turn() {
      return turn();
    },
    get status() {
      return status;
    },
    get error() {
      return error;
    },
    get autoReply() {
      return autoReply;
    },
    get isOver() {
      return isOver();
    },
    get canGoBackToLine() {
      return Boolean(saved);
    },
    evaluation: (position = fen()) => evaluations.get(position),
    play,
    reply,
    playLine,
    pause,
    next,
    goTo,
    undo,
    backToLine,
    toggleAutoReply,
    stop: () => begin(''),
  };
}
