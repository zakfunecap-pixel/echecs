// Échiquier libre : l'utilisateur joue pour les deux camps et chaque coup est noté, ou le moteur déroule la
// meilleure suite. Les deux se passent la main à tout moment, toujours à partir de la position affichée, dans une
// seule ligne de coups. Une ligne quittée pour une autre est gardée : on peut comparer ses essais.
import { Chess } from '../../vendor/chess.js';
import { pace as currentPace, readingTime, slideTime } from '../data/speed.js';
import { finalEvaluation, fromUci, gradeMove } from './analysis.js';
import { analysisOf } from './evaluations.js';
import { positionKey } from './openings.js';
import { savedSuite } from './suites.js';
import { t } from '../i18n.js';

const REPLY_DELAY = 650; // ms, pour laisser le temps de lire l'avis
const ARROWS_DELAY = 2400; // ms après un coup faible : le temps de voir la flèche rouge et la verte
const MAX_AUTO = 300; // garde-fou : la suite se déroule jusqu'au bout de la partie, ou jusqu'à un appui
const MAX_TRIES = 6;
const BY_ENGINE = ['line', 'reply', 'best'];

const wait = (delay) => new Promise((resolve) => setTimeout(resolve, delay));

/** Nombre de coups identiques au début de deux lignes. */
function sharedLength(one, other) {
  let count = 0;
  while (count < one.length && one[count].uci === other[count]?.uci) count++;
  return count;
}

/**
 * Un coup de la ligne : ceux de chess.js, avec { uci, n, mine } et
 *   by    'user' (joué par l'utilisateur), 'reply' (réponse à son coup), 'best' (meilleur coup demandé, un seul),
 *         'line' (ligne de l'ordinateur ou variante connue) ou 'past' (déjà joué dans la partie)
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
 * @param {number} [options.past] combien de ces coups viennent d'une partie, et non d'une ligne conseillée
 * @param {{ucis: string[], by: string, evaluation?: object}[]} [options.others] autres lignes à comparer, depuis la
 *   position de départ, avec l'avis du moteur après leur premier coup s'il est connu
 * @param {''|'w'|'b'|'wb'} [options.computer] couleurs jouées par l'ordinateur, l'adversaire par défaut. '' :
 *   l'utilisateur joue les deux, l'ordinateur ne joue que si on le lui demande. 'wb' : il déroule tout à la lecture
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
    past = 0,
    others = [],
    computer: players = camp === 'w' ? 'b' : 'w',
    isGraded = true,
    isNeutral = false,
    bottom = () => camp,
  } = {},
) {
  let side = camp; // change seulement sur un échiquier neutre
  const evaluations = new Map(evaluation ? [[start, evaluation]] : []); // par FEN
  let steps = [];
  let index = 0; // coups joués à l'endroit affiché
  let tries = []; // lignes quittées pour une autre, la plus récente d'abord : listes de coups
  let status = ''; // '', 'grading' (note un coup), 'reply' (l'ordinateur répond), 'line' (la suite se déroule), 'step'
  let error = '';
  let isWaiting = false; // ⏯ touché alors que c'est à l'utilisateur de jouer
  let computer = players;
  let token = 0; // change à chaque action : une réponse du moteur devenue inutile est ignorée

  const fen = () => (index ? steps[index - 1].after : start);
  const turn = () => fen().split(' ')[1];
  /** Face à face : l'ordinateur a une couleur, l'utilisateur l'autre. */
  const isDuel = () => computer.length === 1;
  /** C'est à l'ordinateur de répondre à l'utilisateur. Seul des deux côtés, il ne joue que pendant la lecture. */
  const isItsTurn = () => isDuel() && turn() === computer;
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

  /** Met une ligne de côté, sauf si elle est déjà contenue dans une autre. */
  function keepTry(line) {
    if (tries.some((other) => sharedLength(other, line) === line.length)) return;
    const longer = tries.filter((other) => sharedLength(other, line) < other.length);
    tries = [line, ...longer].slice(0, MAX_TRIES);
  }

  /** Joue un coup à l'endroit affiché. Si une autre suite y était, elle est mise de côté. */
  function add(move, by) {
    if (index < steps.length) keepTry(steps);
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
    isWaiting = false;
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

  /** Change qui joue. Sur un échiquier neutre, le camp de l'utilisateur est la couleur qu'il garde. */
  function setPlayers(colors) {
    computer = colors;
    if (isNeutral) side = isDuel() ? (computer === 'w' ? 'b' : 'w') : bottom();
  }

  /**
   * Coup de l'utilisateur : noté, puis le moteur répond si c'est au tour de l'adversaire.
   * @returns le coup, avec sa note si le moteur a répondu
   */
  async function play(move) {
    // L'ordinateur avait les deux couleurs : l'utilisateur reprend celle qu'il vient de toucher.
    if (computer.length === 2) setPlayers(turn() === 'w' ? 'b' : 'w');
    const expected = steps[index];
    if (expected?.uci === move.from + move.to + (move.promotion || '')) {
      // Le coup qui suivait déjà : on avance dans la ligne, et l'adversaire y répond.
      expected.isFound = expected.by === 'line';
      index++;
      begin('');
      onChange();
      reply();
      return expected;
    }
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

  /**
   * Joue le coup de l'ordinateur à l'endroit affiché : celui qu'il avait déjà prévu, sinon le meilleur.
   * @param {string} by origine du coup, s'il est nouveau
   * @param {object} [options]
   * @param {number} [options.delay] ms à laisser passer avant qu'il soit joué
   * @param {boolean} [options.isLong] ajoute toute la suite si elle est déjà connue
   */
  async function playEngine(my, by, { delay = 0, isLong = false } = {}) {
    const upcoming = steps[index];
    let ucis = [];
    if (BY_ENGINE.includes(upcoming?.by)) await wait(delay);
    else {
      const suite = isLong && (await savedSuite(fen()));
      const [found] = await Promise.all([suite || evaluationOf(fen()), wait(delay)]);
      ucis = suite || [found.best];
    }
    if (my !== token) return;
    const target = index + 1;
    if (ucis.length && ucis[0] !== upcoming?.uci) for (const uci of ucis) add(fromUci(uci), by);
    index = target;
    evaluationOf(fen()).then(onChange, () => {}); // pour la barre, et pour noter plus vite le coup suivant
    onChange();
  }

  /** Fait jouer l'adversaire, si c'est à lui et si l'ordinateur s'en charge. */
  async function reply(by = 'reply') {
    if (!isItsTurn() || isOver()) return;
    const my = begin('reply');
    onChange();
    try {
      const { by: author, text } = steps[index - 1] || {};
      // « Meilleur coup » : la pièce a le temps d'arriver, et l'œil de se poser, avant que l'adversaire réponde.
      const isSeen = !author || author === 'user';
      await playEngine(my, by, {
        delay: text ? ARROWS_DELAY : isSeen ? REPLY_DELAY : slideTime() + REPLY_DELAY,
      });
      end(my);
    } catch (reason) {
      fail(my, reason);
    }
  }

  /**
   * ⏯, toujours à partir de l'endroit affiché.
   * L'ordinateur ne joue que ses couleurs. Avec les deux, il déroule la suite sans fin ; avec une seule, il joue
   * son coup et attend ; avec aucune, il ne joue rien. Une couleur réglée sur « Moi » ne bouge jamais ici.
   */
  async function playLine() {
    const canPlay = () => computer.includes(turn()) && !isOver();
    if (!canPlay()) {
      begin('');
      isWaiting = !isOver();
      return onChange();
    }
    const my = begin('line');
    onChange();
    try {
      for (let count = 0; count < MAX_AUTO && my === token && canPlay(); count++) {
        await playEngine(my, 'line', { isLong: computer.length === 2 });
        await wait(currentPace()); // compté depuis le coup affiché : la pièce a toujours le temps d'arriver
        const { note = '', isGiven } = steps[index - 1] || {};
        if (isGiven && note && my === token) await wait(readingTime(note) - currentPace());
      }
      end(my);
    } catch (reason) {
      fail(my, reason);
    }
  }

  /** Une démonstration demandée par l'utilisateur : les deux couleurs passent à l'ordinateur, et il déroule. */
  function demonstrate() {
    setPlayers('wb');
    return playLine();
  }

  /** Un seul coup de l'ordinateur, le meilleur, pour le camp dont c'est le tour. */
  async function playOne(by) {
    if (isOver() || status === 'step') return;
    const my = begin('step');
    onChange();
    try {
      await playEngine(my, by);
      end(my);
      // Le coup a été demandé par l'utilisateur : l'adversaire y répond comme s'il l'avait joué.
      if (my === token && by === 'best') reply();
    } catch (reason) {
      fail(my, reason);
    }
  }

  /** ▶ : le coup suivant s'il existe, sinon le meilleur coup du moteur. Toujours un coup à la fois. */
  const next = () => (index < steps.length ? goTo(index + 1) : playOne('line'));

  function goTo(target) {
    begin('');
    index = Math.max(0, Math.min(steps.length, target));
    onChange();
  }

  /** Arrête la suite. Si elle n'était pas prévue plus loin, l'adversaire finit son coup : l'utilisateur peut jouer. */
  function pause() {
    begin('');
    onChange();
    if (index === steps.length) reply('line');
  }

  /**
   * L'utilisateur veut jouer, mais c'est à l'adversaire : il joue d'abord, le coup déjà prévu s'il y en a un.
   * Pendant une démonstration, l'utilisateur reprend sa couleur.
   */
  function takeHand() {
    if (computer.length === 2) {
      setPlayers(side === 'w' ? 'b' : 'w');
      onChange();
    }
    if (status || !isItsTurn()) return;
    if (index < steps.length) goTo(index + 1);
    else reply('line');
  }

  /** Reprend le dernier coup demandé par l'utilisateur, et la réponse. La suite qui était là avant revient. */
  function undo() {
    begin('');
    if (['line', 'past'].includes(steps[index - 1]?.by)) {
      // La ligne reste entière. Contre l'ordinateur, on remonte jusqu'à son propre tour.
      do index--;
      while (index && isItsTurn());
    } else {
      let undone;
      do undone = steps[--index];
      while (index && undone.by === 'reply');
      const before = tries.find((line) => line.length > index && sharedLength(line, steps) === index);
      tries = tries.filter((line) => line !== before);
      const isKept = ['line', 'past'].includes(undone.by); // un coup prévu, que l'utilisateur avait trouvé
      steps = before || steps.slice(0, isKept ? index + 1 : index);
    }
    onChange();
    reply();
  }

  /** Affiche un autre essai, juste après le coup qui le distingue de la ligne affichée, elle-même gardée. */
  function openTry(line) {
    begin('');
    const shared = sharedLength(line, steps);
    tries = tries.filter((other) => other !== line);
    if (shared < steps.length) keepTry(steps);
    steps = line;
    index = Math.min(shared + 1, line.length);
    onChange();
  }

  /** La ligne affichée n'est plus la variante donnée au départ. Sur l'échiquier libre, il n'y en a pas. */
  const isAway = () => !isNeutral && sharedLength(steps, known) < Math.max(steps.length, known.length);

  /** Revient sur la variante, là où l'utilisateur l'a quittée, en gardant son essai. S'il y est déjà : au début. */
  function goHome() {
    if (!isAway()) return goTo(0);
    begin('');
    const shared = sharedLength(steps, known);
    tries = tries.filter((line) => line !== known);
    if (shared < steps.length) keepTry(steps);
    steps = known;
    index = Math.min(index, shared);
    onChange();
  }

  /** Les coups de la ligne, sans ceux que l'ordinateur a prévus après l'endroit affiché. */
  function withoutPlans() {
    const kept = steps.findLastIndex((step) => step.by !== 'line' || step.isGiven) + 1;
    return steps.slice(0, Math.max(index, kept));
  }

  /**
   * « Moi / L'ordi », pour une couleur : décide seulement de qui la joue. La position reste la même.
   * Avec les deux couleurs, l'ordinateur continue seul, jusqu'à pause.
   */
  function setComputer(color, isComputer) {
    setPlayers([...'wb'].filter((c) => (c === color ? isComputer : computer.includes(c))).join(''));
    if (isComputer && status === 'line') return onChange(); // il joue déjà
    if (computer.length === 2) return playLine();
    begin('');
    onChange();
    reply();
  }

  // La suite déjà connue est là dès le départ : on peut la lire en entier et y sauter.
  given.forEach((move, i) => {
    const isPast = i < past;
    const step = add(fromUci(move.lan || move.uci), isPast ? 'past' : 'line');
    Object.assign(step, { isGiven: !isPast, note: move.note });
  });
  if (!given.length && title && evaluation) for (const uci of evaluation.pv) add(fromUci(uci), 'line');
  const known = steps;
  for (const { ucis, by, evaluation: seen } of others) {
    [steps, index] = [[], 0];
    for (const uci of ucis) add(fromUci(uci), by);
    if (seen && steps.length) evaluations.set(steps[0].after, seen);
    if (sharedLength(steps, known) < steps.length) tries.push(steps);
  }
  [steps, index] = [known, first];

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
    /** L'utilisateur a touché ⏯, mais c'est à lui de jouer. */
    get isWaiting() {
      return isWaiting;
    },
    get error() {
      return error;
    },
    /** Couleurs jouées par l'ordinateur : '', 'w', 'b' ou 'wb'. */
    get computer() {
      return computer;
    },
    get isOver() {
      return isOver();
    },
    /** Autres essais, avec le nombre de coups qu'ils partagent avec la ligne affichée. */
    get tries() {
      return tries
        .map((line) => ({ line, shared: sharedLength(line, steps) }))
        .filter(({ line, shared }) => shared < line.length);
    },
    get isAway() {
      return isAway();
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
    demonstrate,
    playBest: () => playOne('best'),
    pause,
    takeHand,
    next,
    goTo,
    undo,
    openTry,
    goHome,
    setComputer,
    stop: () => begin(''),
  };
}
