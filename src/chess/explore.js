// Échiquier libre : l'utilisateur joue pour les deux camps et chaque coup est noté, ou le moteur déroule la
// meilleure suite. Les deux se mélangent dans une seule ligne de coups, qui peut partir d'une variante connue.
import { Chess } from '../../vendor/chess.js';
import { PACE, readingTime } from '../config.js';
import { finalEvaluation, fromUci, gradeMove } from './analysis.js';
import { analysisOf } from './evaluations.js';
import { positionKey } from './openings.js';
import { savedSuite } from './suites.js';
import { t } from '../i18n.js';

const REPLY_DELAY = 650; // ms, pour laisser le temps de lire l'avis
const ARROWS_DELAY = 2400; // ms après un coup faible : le temps de voir la flèche rouge et la verte
const MAX_AUTO = 300; // garde-fou : la suite se déroule jusqu'au bout de la partie, ou jusqu'à un appui

const wait = (delay) => new Promise((resolve) => setTimeout(resolve, delay));

/**
 * Un coup de la ligne : ceux de chess.js, avec { uci, n, mine } et
 *   by    'user' (joué par l'utilisateur), 'reply' (réponse à son coup), 'best' (meilleur coup demandé, un seul)
 *         ou 'line' (ligne de l'ordinateur)
 *   kind, text, w0, w1, best   note du coup, pour ceux de l'utilisateur, une fois le moteur passé
 *   note      texte écrit d'avance, pour une variante connue
 *   isGiven   vient de la variante connue ; isFound : l'utilisateur l'a joué lui-même
 *
 * @param {string} start position de départ
 * @param {'w'|'b'} camp camp de l'utilisateur
 * @param {() => void} onChange appelé à chaque changement à afficher
 * @param {object} [options]
 * @param {string} [options.title] ce que montre la ligne de l'ordinateur ; elle est alors chargée d'avance
 * @param {object} [options.evaluation] avis déjà connu sur la position de départ
 * @param {object[]} [options.moves] variante connue : coups de chess.js, avec `note` s'il y a un texte
 * @param {number} [options.index] coups de cette variante déjà joués à l'ouverture
 * @param {boolean} [options.autoReply] « Adversaire : l'ordi ». Sinon l'utilisateur joue aussi les pièces
 *   adverses : l'ordinateur ne joue alors aucun coup de lui-même, seulement « Meilleur coup », un à la fois
 * @param {boolean} [options.isGraded] false : ni note ni moteur, pour jouer à deux
 * @param {boolean} [options.isNeutral] personne n'a de camp attitré : « ton coup » est celui qu'on vient de jouer
 * @param {() => 'w'|'b'} [options.bottom] échiquier neutre : camp du bas, celui que l'utilisateur garde quand
 *   l'ordinateur prend l'adversaire
 */
export function createExploration(
  start,
  camp,
  onChange,
  {
    title = '',
    evaluation = null,
    moves: given = [],
    index: first = 0,
    autoReply: replies = true,
    isGraded = true,
    isNeutral = false,
    bottom = () => camp,
  } = {},
) {
  let side = camp; // change seulement sur un échiquier neutre
  const evaluations = new Map(evaluation ? [[start, evaluation]] : []); // par FEN
  let steps = [];
  let index = 0; // coups joués à l'endroit affiché
  let saved = null; // ligne quittée pour essayer autre chose : { steps, index, isGiven }
  let status = ''; // '', 'grading' (note un coup), 'reply' (l'ordinateur répond), 'line' (la suite se déroule), 'step'
  let error = '';
  let autoReply = replies;
  let token = 0; // change à chaque action : une réponse du moteur devenue inutile est ignorée

  const fen = () => (index ? steps[index - 1].after : start);
  const turn = () => fen().split(' ')[1];
  /** Troisième passage par la même position : la partie serait nulle, et le moteur tournerait en rond. */
  function isRepeated() {
    const key = positionKey(fen());
    const seen = [start, ...steps.slice(0, index).map((step) => step.after)];
    return seen.filter((position) => positionKey(position) === key).length > 2;
  }
  const isOver = () => Boolean(finalEvaluation(fen())) || isRepeated();

  async function evaluationOf(position) {
    if (!evaluations.has(position)) evaluations.set(position, await analysisOf(position));
    return evaluations.get(position);
  }

  /** Joue un coup à l'endroit affiché. Les coups qui suivaient sont oubliés. */
  function add(move, by) {
    const played = new Chess(fen()).move(move);
    const n = +played.before.split(' ')[5];
    const step = Object.assign(played, { uci: played.lan, n, by });
    step.mine = isNeutral ? by === 'user' : step.color === side;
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
    if (my === token) error = t`Le moteur ne répond pas (${reason.message}).`;
    end(my);
  }

  /**
   * Coup de l'utilisateur : noté, puis le moteur répond si c'est au tour de l'adversaire.
   * @returns le coup, avec sa note si le moteur a répondu
   */
  async function play(move) {
    const expected = steps[index];
    if (expected?.by === 'line' && expected.uci === move.from + move.to + (move.promotion || '')) {
      // Le coup prévu : on avance dans la ligne, et l'adversaire y répond.
      expected.isFound = true;
      index++;
      begin('');
      onChange();
      reply();
      return expected;
    }
    const isOnLine = [steps[index - 1], steps[index]].some((step) => step?.by === 'line');
    // La variante connue reste celle où l'on revient, même après un détour par une autre ligne.
    if (isOnLine && !saved?.isGiven) saved = { steps, index, isGiven: Boolean(steps[0].isGiven) };
    const step = add(move, 'user');
    if (!isGraded) {
      begin('');
      onChange();
      return step;
    }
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
    const upcoming = steps[index];
    if (!autoReply || (upcoming && upcoming.by !== 'line') || turn() === side || isOver()) return;
    const my = begin('reply');
    onChange();
    if (upcoming) {
      await wait(REPLY_DELAY);
      if (my !== token) return;
      index++;
      end(my);
      return;
    }
    try {
      const delay = steps[index - 1]?.text ? ARROWS_DELAY : REPLY_DELAY;
      const [{ best }] = await Promise.all([evaluationOf(fen()), wait(delay)]);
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
      const suite = await savedSuite(fen());
      const { best } = suite ? {} : await evaluationOf(fen());
      if (my !== token) return;
      const target = index + 1;
      for (const uci of suite || [best]) add(fromUci(uci), 'line');
      index = target;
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
        const { note = '', isGiven } = steps[index - 1] || {};
        if (isGiven && note && my === token) await wait(readingTime(note) - PACE);
      }
      end(my);
    } catch (reason) {
      fail(my, reason);
    }
  }

  /** « Meilleur coup » quand l'utilisateur joue les deux camps : un seul coup, pour celui dont c'est le tour. */
  async function playBest() {
    if (steps[index]?.by === 'line') return goTo(index + 1); // le coup de la variante
    if (isOver() || status === 'step') return;
    const my = begin('step');
    onChange();
    try {
      const { best } = await evaluationOf(fen());
      if (my !== token) return;
      add(fromUci(best), 'best');
      evaluationOf(fen()).then(onChange, () => {});
      end(my);
    } catch (reason) {
      fail(my, reason);
    }
  }

  /** ▶ : le coup suivant s'il existe, sinon le meilleur coup du moteur, sauf si l'utilisateur joue les deux camps. */
  async function next() {
    if (index < steps.length) return goTo(index + 1);
    if (!autoReply || isOver() || status === 'step') return;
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
    if (index === steps.length) reply('line');
  }

  /** Reprend le dernier coup de l'utilisateur, et la réponse qui l'a suivi. */
  function undo() {
    if (steps[index - 1]?.by === 'line') return goTo(index - 1); // la ligne reste entière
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

  /** Les coups de la ligne, sans ceux que l'ordinateur a prévus après l'endroit affiché. */
  function withoutPlans() {
    const kept = steps.findLastIndex((step) => step.by !== 'line' || step.isGiven) + 1;
    return steps.slice(0, Math.max(index, kept));
  }

  /** « Adversaire : l'ordi / moi » : décide seulement de qui joue les pièces adverses. */
  function toggleAutoReply() {
    autoReply = !autoReply;
    if (autoReply) {
      if (isNeutral) side = bottom();
    } else {
      steps = withoutPlans(); // sinon ▶ et ⏯ continueraient à jouer pour l'adversaire
    }
    begin('');
    onChange();
    reply();
  }

  // La suite déjà connue est là dès le départ : on peut la lire en entier et y sauter.
  for (const move of given) {
    Object.assign(add(fromUci(move.lan || move.uci), 'line'), { isGiven: true, note: move.note });
  }
  if (!given.length && title && evaluation) for (const uci of evaluation.pv) add(fromUci(uci), 'line');
  index = first;

  // Évalue la position de départ tout de suite : la barre est juste et le premier avis vient plus vite.
  if (isGraded) evaluationOf(fen()).then(onChange, () => {});

  return {
    get side() {
      return side;
    },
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
    /** Nombre de coups de la variante connue. */
    known: given.length,
    isGraded,
    isNeutral,
    evaluation: (position = fen()) => evaluations.get(position),
    withoutPlans,
    play,
    reply,
    playLine,
    playBest,
    pause,
    next,
    goTo,
    undo,
    backToLine,
    toggleAutoReply,
    stop: () => begin(''),
  };
}
