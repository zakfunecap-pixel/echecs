// Essai de coups à partir d'une position : chaque coup est noté par le moteur, qui peut répondre.
import { Chess } from '../../vendor/chess.js';
import { finalEvaluation, fromUci, gradeMove } from './analysis.js';
import { evaluate } from './engine.js';

const REPLY_DELAY = 500; // ms, pour laisser le temps de lire l'avis

const evaluateFen = async (fen) => {
  const known = finalEvaluation(fen);
  return known ? { ...known, over: true, best: '', pv: [] } : evaluate(fen);
};

/**
 * @param {string} fen position de départ
 * @param {'w'|'b'} side camp de l'utilisateur
 * @param {() => void} onChange appelé à chaque changement à afficher
 */
export function createExploration(fen, side, onChange) {
  const chess = new Chess(fen);
  const steps = []; // coups joués et notés
  const evaluations = new Map(); // par FEN
  let token = 0; // change à chaque action : une réponse du moteur devenue inutile est ignorée

  const exploration = {
    chess,
    side,
    steps,
    autoReply: true,
    busy: false,
    error: '',
    hint: null,
    evaluation: (position = chess.fen()) => evaluations.get(position),
    play,
    undo,
    rewind,
    toggleAutoReply,
    showHint,
    reply,
    stop: () => token++,
  };

  async function evaluationOf(position) {
    if (!evaluations.has(position)) evaluations.set(position, await evaluateFen(position));
    return evaluations.get(position);
  }

  /** Joue un coup, le note, puis fait répondre le moteur si c'est au tour de l'adversaire. */
  async function play(move) {
    const my = ++token;
    const played = chess.move(move);
    const step = {
      san: played.san,
      uci: played.lan,
      from: played.from,
      to: played.to,
      before: played.before,
      after: played.after,
      color: played.color,
      n: +played.before.split(' ')[5],
      mine: played.color === side,
    };
    steps.push(step);
    exploration.busy = true;
    exploration.hint = null;
    exploration.error = '';
    onChange();
    try {
      const before = await evaluationOf(step.before);
      const after = await evaluationOf(step.after);
      Object.assign(step, gradeMove(step, before, after), { best: before.best });
      if (my !== token) return;
      exploration.busy = false;
      onChange();
      reply();
    } catch (error) {
      if (my === token) fail(error);
    }
  }

  function fail(error) {
    exploration.busy = false;
    exploration.error = `Le moteur ne répond pas (${error.message}).`;
    onChange();
  }

  /** Fait jouer le meilleur coup de l'adversaire, si c'est à lui et si la réponse automatique est active. */
  async function reply() {
    if (!exploration.autoReply || chess.isGameOver() || chess.turn() === side) return;
    const my = ++token;
    try {
      const { best } = await evaluationOf(chess.fen());
      await new Promise((resolve) => setTimeout(resolve, REPLY_DELAY));
      if (my === token) play(fromUci(best));
    } catch (error) {
      if (my === token) fail(error);
    }
  }

  /** Repart d'une position déjà passée : les coups joués ensuite sont oubliés. */
  function rewind(count) {
    token++;
    exploration.busy = false;
    while (steps.length > count && chess.undo()) steps.pop();
  }

  /** Reprend le dernier coup de l'utilisateur, et la réponse qui l'a suivi. */
  function undo() {
    token++;
    exploration.busy = false;
    exploration.hint = null;
    do {
      if (!chess.undo()) break;
      steps.pop();
    } while (exploration.autoReply && chess.turn() !== side && steps.length);
    onChange();
    reply();
  }

  function toggleAutoReply() {
    exploration.autoReply = !exploration.autoReply;
    onChange();
    reply();
  }

  async function showHint() {
    const my = token;
    try {
      const { best } = await evaluationOf(chess.fen());
      if (my !== token || !best) return;
      exploration.hint = fromUci(best);
      onChange();
    } catch (error) {
      if (my === token) fail(error);
    }
  }

  // Évalue la position de départ tout de suite : la barre est juste et le premier avis vient plus vite.
  evaluationOf(fen).then(onChange, () => {});

  return exploration;
}
