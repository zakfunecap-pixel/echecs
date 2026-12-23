// « Pourquoi ce coup ? » : explique un coup recommandé en quelques images.
//
//   1. ce que l'adversaire menace, s'il menace quelque chose
//   2. le coup, et ce qu'il vise
//   3. la suite, jusqu'à ce que le gain soit sur l'échiquier
//   4. le résultat
//   5. si l'utilisateur a essayé autre chose : comment l'adversaire répond
//
// Rien n'est supposé : les menaces, les suites et les gains viennent tous du moteur ou de l'échiquier.
import { Chess } from '../../vendor/chess.js';
import {
  chancesFor,
  describeMaterial,
  lastingGain,
  matesAgainst,
  matesFor,
  materialBalance,
  playLine,
} from './analysis.js';
import { describeMove, summarize, targetsOf } from './lines.js';
import { capital, spoken } from './words.js';
import { percent, t } from '../i18n.js';

const LINE = 10;
const QUIET_MOVES = 3; // sans gain de pièce, on montre le coup, la réponse et le coup d'après
const REAL_LOSS = 2; // en pions
const CLOSE = 5; // points de chances : en dessous, deux coups se valent

/** « Dame h5 fait échec », mais « Dame prend le fou en a3 » : la prise est déjà dans la description. */
export function sentence(move, previous) {
  const name = spoken(move.san);
  if (move.san.endsWith('#')) return t`${capital(spoken(move.san.replace('#', '')))} : échec et mat.`;
  const subject = move.captured ? name.split(' ')[0] : name;
  return t`${capital(subject)} ${describeMove(move, previous)}.`;
}

const chances = (evaluation, side) => percent(chancesFor(evaluation, side) / 100);

/** Même position, mais à l'adversaire de jouer. Null si c'est impossible (échec). */
function passTurn(fen) {
  if (new Chess(fen).isCheck()) return null;
  const fields = fen.split(' ');
  fields[1] = fields[1] === 'w' ? 'b' : 'w';
  fields[3] = '-';
  try {
    return new Chess(fields.join(' ')).fen();
  } catch {
    return null;
  }
}

async function threatStep(fen, side, analyse) {
  const passed = passTurn(fen);
  if (!passed) {
    return new Chess(fen).isCheck()
      ? { fen, title: t`Ton roi est en échec`, text: t`Il faut d’abord parer cet échec.`, arrows: [] }
      : null;
  }
  const evaluation = await analyse(passed);
  const line = playLine(passed, evaluation.pv, LINE);
  if (!line.length) return null;
  const isMate = matesAgainst(evaluation, side);
  const loss = -lastingGain(passed, line, side);
  if (!isMate && loss < REAL_LOSS) return null;
  const isNow = line[0].san.endsWith('#');
  const effect = isMate
    ? t`il te mate en ${Math.abs(evaluation.mate)} coup${Math.abs(evaluation.mate) > 1 ? 's' : ''}`
    : t`il gagne ${describeMaterial(loss)}`;
  return {
    fen,
    title: t`D’abord, le danger`,
    text: isNow
      ? t`Si tu ne fais rien, ton adversaire joue ${spoken(line[0].san.replace('#', ''))} : échec et mat.`
      : t`Si tu ne fais rien, ton adversaire joue ${spoken(line[0].san)} et ${effect}.`,
    arrows: [{ from: line[0].from, to: line[0].to, role: 'reply', label: t`Ce qu’il menace` }],
  };
}

/** Nombre de coups à montrer : jusqu'au mat, ou jusqu'à ce que le gain soit pris. */
export function shownLength(fen, line, side) {
  if (line.at(-1).san.endsWith('#')) return line.length;
  const gain = lastingGain(fen, line, side);
  if (gain < REAL_LOSS) return Math.min(QUIET_MOVES, line.length);
  const start = materialBalance(fen, side);
  const index = line.findIndex((move, i) => {
    const isCalm = !line[i + 1]?.captured;
    return isCalm && materialBalance(move.after, side) - start >= gain;
  });
  return index < 0 ? line.length : index + 1;
}

export const targetArrows = (move) =>
  targetsOf(move).map(({ square }) => ({ from: move.to, to: square, role: 'plan', label: t`Ce qu’il vise` }));

function triedSteps(fen, tried, side, before, after, title = t`Et ton coup ?`) {
  const [move] = playLine(fen, [tried]);
  const replies = playLine(move.after, after.pv, LINE);
  const played = capital(spoken(move.san));
  const [now, then] = [chances(before, side), chances(after, side)];
  const steps = [
    {
      fen: move.after,
      last: move,
      title,
      text: t`Tu as joué ${spoken(move.san)}.`,
      arrows: [],
    },
  ];
  const [reply] = replies;
  if (chancesFor(before, side) - chancesFor(after, side) < CLOSE) {
    steps[0].text = matesFor(before, side)
      ? t`${played} garde l’avantage, mais tu avais un mat en ${Math.abs(before.mate)}.`
      : t`${played} n’est pas mauvais : tes chances sont presque les mêmes (${then} au lieu de ${now}).`;
    return steps;
  }
  if (!reply) return steps;
  // Compté depuis la position de départ : prendre une dame puis perdre une tour reste un gain.
  const total = lastingGain(fen, [move, ...replies], side);
  let effect = t`Tes chances tombent à ${then}, au lieu de ${now}.`;
  if (matesAgainst(after, side)) effect = t`Et tu ne peux plus éviter le mat.`;
  else if (total <= -REAL_LOSS) effect = t`Au bout de cette suite, tu perds ${describeMaterial(-total)}.`;
  else if (matesFor(before, side) && !matesFor(after, side)) effect = t`Le mat forcé n’est plus là.`;
  else if (total >= REAL_LOSS)
    effect = t`Tu gagnes moins qu’avec le bon coup : ${then} de chances au lieu de ${now}.`;
  steps[0].arrows = [{ from: reply.from, to: reply.to, role: 'reply', label: t`Sa réponse` }];
  // La suite va jusqu'à la pièce perdue ou au mat : on voit le dégât, on ne fait pas que le lire.
  const rival = reply.color;
  const isCostly = matesAgainst(after, side) || lastingGain(move.after, replies, rival) >= REAL_LOSS;
  const shown = replies.slice(0, isCostly ? shownLength(move.after, replies, rival) : 1);
  shown.forEach((next, i) => {
    const text = sentence(next, i ? shown[i - 1] : move);
    steps.push({
      fen: next.after,
      last: next,
      title: i ? (next.color === side ? t`Ensuite, toi` : t`Il continue`) : t`Pourquoi ça ne marche pas`,
      text: [
        i ? text : t`Ton adversaire répond : ${text.replace(/^./, (letter) => letter.toLowerCase())}`,
        i === shown.length - 1 && effect,
      ]
        .filter(Boolean)
        .join(' '),
      arrows: [],
    });
  });
  return steps;
}

/**
 * @param {object} options
 * @param {string} options.fen position où le coup est recommandé, à l'utilisateur de jouer
 * @param {string[]} [options.moves] suite sûre (solution d'un problème, variante) ; celle du moteur par défaut
 * @param {string} [options.tried] coup essayé par l'utilisateur
 * @param {string} [options.played] coup joué par l'utilisateur dans sa partie, expliqué en premier
 * @param {string} [options.idea] idée générale, ajoutée à la fin
 * @param {(fen: string) => Promise<object>} options.analyse voir evaluations.js
 * @returns {Promise<{fen: string, last?: object, title: string, text: string, arrows: object[]}[]>}
 */
export async function explainWhy({ fen, moves = null, tried = '', played = '', idea = '', analyse }) {
  const side = fen.split(' ')[1];
  const evaluation = await analyse(fen);
  let pv = moves || evaluation.pv;
  if (moves && evaluation.best === moves[0] && evaluation.pv.length > moves.length) pv = evaluation.pv;
  const known = playLine(fen, pv, LINE);
  if (moves && known.length < LINE && pv === moves) {
    const tail = await analyse(known.at(-1).after);
    pv = [...moves, ...tail.pv.slice(0, 4)];
  }
  const line = playLine(fen, pv, LINE);
  if (!line.length) return [];

  const steps = [];
  // D'abord ce qui n'allait pas dans la partie, puis ce qu'il fallait jouer.
  if (played && played !== line[0].lan) {
    const [move] = playLine(fen, [played]);
    const after = await analyse(move.after);
    steps.push(...triedSteps(fen, played, side, evaluation, after, t`Ton coup dans la partie`));
  }
  const threat = await threatStep(fen, side, analyse);
  if (threat) steps.push(threat);
  line.slice(0, shownLength(fen, line, side)).forEach((move, i) => {
    const isMine = move.color === side;
    steps.push({
      fen: move.after,
      last: move,
      isLine: true,
      title: i ? (isMine ? t`Ensuite, toi` : t`Il répond`) : t`Le bon coup`,
      text: sentence(move, line[i - 1]),
      arrows: isMine ? targetArrows(move) : [],
    });
  });
  const last = steps.at(-1);
  // Le danger est écarté si la meilleure suite ne perd ni pièce ni roi.
  const isSafe = threat && !matesAgainst(evaluation, side) && lastingGain(fen, line, side) > -REAL_LOSS;
  steps.push({
    fen: last.fen,
    last: last.last,
    title: t`Résultat`,
    text: [isSafe && t`Le danger est écarté.`, summarize(fen, { ...evaluation, pv }, side), idea]
      .filter(Boolean)
      .join(' '),
    arrows: [],
  });
  if (tried && tried !== line[0].lan && tried !== played) {
    const [move] = playLine(fen, [tried]);
    if (move) steps.push(...triedSteps(fen, tried, side, evaluation, await analyse(move.after)));
  }
  return steps;
}

/** Pourquoi un coup essayé n'est pas bon, sans montrer la solution. */
export async function explainTried({ fen, tried, analyse }) {
  const [move] = playLine(fen, [tried]);
  const side = move.color;
  return triedSteps(fen, tried, side, await analyse(fen), await analyse(move.after), t`Ton coup`);
}

/**
 * Lecture de l'explication, image par image.
 * @param {object} options voir explainWhy, plus `onChange`, appelé à chaque changement à afficher, et
 *   `explain` pour une autre explication de même forme (voir rival.js), avec `loading`, son titre d'attente
 */
export function createWhy({ onChange, explain = explainWhy, loading = t`Pourquoi ce coup ?`, ...options }) {
  let steps = [];
  let index = 0;
  let error = '';
  const why = {
    get step() {
      const text = error || t`Je prépare l’explication…`;
      return steps[index] || { fen: options.fen, last: options.last, title: loading, text, arrows: [] };
    },
    /** Coups de la bonne suite, pour continuer à partir de là une fois l'explication fermée. */
    get line() {
      return steps.filter((step) => step.isLine).map((step) => step.last);
    },
    get isFirst() {
      return !index;
    },
    get isLast() {
      return index >= steps.length - 1;
    },
    get index() {
      return index;
    },
    get count() {
      return Math.max(0, steps.length - 1);
    },
    goTo(target) {
      index = target;
      onChange();
    },
    /** Résolue quand l'explication est prête. */
    ready: explain(options)
      .then((list) => {
        steps = list;
        if (!list.length) error = t`Je n’ai pas d’explication sûre pour ce coup.`;
      })
      .catch((reason) => {
        error = t`Le moteur ne répond pas (${reason.message}).`;
      })
      .then(onChange),
  };
  return why;
}
