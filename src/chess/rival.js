// « Et son coup ? » : ce que vaut un coup de l'adversaire, comment en profiter, et ce qu'il pouvait jouer.
//
// Les coups adverses des variantes sont notés d'avance par Stockfish (data/repliques.json, voir
// tools/rate-replies.mjs). Pour les autres, le moteur du téléphone cherche à la demande.
import { Chess } from '../../vendor/chess.js';
import { REPLIES_URL } from '../config.js';
import { chancesFor, kindOf, playLine } from './analysis.js';
import { search } from './engine.js';
import { describeMove } from './lines.js';
import { positionKey } from './openings.js';
import { sentence, shownLength, targetArrows } from './why.js';
import { capital, spoken } from './words.js';
import { t } from '../i18n.js';

const LIVE = { depth: 14, movetime: 900, lines: 4 };
const CLOSE = 8; // chances perdues : au-delà, un autre coup ne vaut pas la peine d'être montré
const LOSING = 30; // chances de l'adversaire en dessous desquelles il est déjà mal
const PUNISHED = 4; // coups montrés au plus pour profiter d'une faute

const VERDICTS = {
  best: t`C’est un bon coup, l’un des meilleurs ici.`,
  ok: t`C’est un bon coup, même si d’autres sont un peu meilleurs.`,
  inacc: t`C’est un coup imprécis : il avait mieux.`,
  mistake: t`Tu as raison d’être surpris : c’est une erreur. La variante t’apprend à en profiter.`,
  losing: t`Il est déjà mal : aucun coup ne le sauve vraiment, et celui-ci est parmi les moins mauvais.`,
  blunder: t`Tu as raison d’être surpris : c’est une grosse erreur. La variante t’apprend à en profiter.`,
};

let ratings = null; // { « <position> <coup> » : [chances perdues, [[autre coup, chances perdues], …], suite] }
let loading = null;

/** À appeler avant d'afficher une variante, pour que weaknessOf réponde tout de suite. */
export const loadRatings = () =>
  (loading ||= fetch(REPLIES_URL)
    .then((response) => (response.ok ? response.json() : {}))
    .then((found) => (ratings = found))
    .catch(() => (loading = null))); // hors ligne : nouvel essai la prochaine fois

const savedRating = (move) => ratings?.[`${positionKey(move.before)} ${move.lan}`];

/** Phrase à ajouter sous un coup adverse faible d'une variante, ou ''. */
export function weaknessOf(move) {
  const [drop = 0] = savedRating(move) || [];
  if (drop >= 10) return t`Son coup est une erreur : profites-en.`;
  return drop >= 5 ? t`Son coup est imprécis.` : '';
}

async function ratingOf(move, analyse) {
  await loadRatings();
  const saved = savedRating(move);
  if (saved) return saved;
  const found = await search(move.before, LIVE);
  // `search` parle pour le camp au trait, donc pour l'adversaire.
  const chances = ({ cp, mate }) => chancesFor({ cp, mate }, 'w');
  const after = await analyse(move.after);
  const best = chances(found[0]);
  const same = found.find((candidate) => candidate.move === move.lan);
  const drop = Math.max(0, best - (same ? chances(same) : chancesFor(after, move.color)));
  const others = found
    .filter((candidate) => candidate.move !== move.lan)
    .map((candidate) => [candidate.move, best - chances(candidate)])
    .filter(([, loss]) => loss < CLOSE);
  return [drop, others, after.pv.join(' ')];
}

const listOf = (names) =>
  names.length > 1 ? t`${names.slice(0, -1).join(', ')} ou ${names.at(-1)}` : names.join('');

/**
 * Même forme que explainWhy : une suite d'images.
 * @param {object} options
 * @param {object} options.move coup de l'adversaire : { before, from, to, promotion }
 * @param {{count: number, total: number}} [options.faced] combien de fois l'utilisateur l'a rencontré
 * @param {(fen: string) => Promise<object>} options.analyse voir evaluations.js
 */
export async function explainRival({ move: { before, from, to, promotion }, faced = null, analyse }) {
  const move = new Chess(before).move({ from, to, promotion });
  const [drop, others, punishment] = await ratingOf(move, analyse);
  const kind = kindOf(drop, false);
  const isWeak = drop >= 5;
  // Le moins mauvais coup d'une position perdante n'est pas un « bon coup ».
  const isLosing = !isWeak && chancesFor(await analyse(move.after), move.color) < LOSING;
  const habit = faced?.count
    ? t`Dans tes parties, tes adversaires l’ont joué ${faced.count} fois sur ${faced.total} dans cette position.`
    : '';
  const steps = [
    {
      fen: move.after,
      last: move,
      title: t`Son coup : ${spoken(move.san)}`,
      text: [t`Ce coup ${describeMove(move)}.`, isLosing ? VERDICTS.losing : VERDICTS[kind], habit]
        .filter(Boolean)
        .join(' '),
      arrows: targetArrows(move),
    },
  ];

  if (isWeak) {
    const side = move.color === 'w' ? 'b' : 'w';
    const line = playLine(move.after, punishment.split(' ').filter(Boolean), PUNISHED);
    const count = line.length ? shownLength(move.after, line, side) : 0;
    line.slice(0, count).forEach((reply, i) => {
      steps.push({
        fen: reply.after,
        last: reply,
        title: i ? (reply.color === side ? t`Ensuite, toi` : t`Il répond`) : t`Comment en profiter`,
        text: sentence(reply, line[i - 1] || move),
        arrows: reply.color === side ? targetArrows(reply) : [],
      });
    });
  }

  const options = others.map(([uci, loss]) => ({ move: playLine(move.before, [uci])[0], loss }));
  steps.push({
    fen: move.before,
    title: t`Ce qu’il pouvait jouer`,
    text: options.length
      ? t`Il pouvait aussi jouer ${listOf(options.map((option) => spoken(option.move.san)))}.`
      : isWeak
        ? t`Le moteur ne lui trouve pas de bonne solution ici.`
        : t`Presque rien d’autre : les autres coups sont nettement moins bons.`,
    arrows: options.map(({ move: { from, to } }) => ({ from, to, role: 'plan', label: t`Autres coups` })),
  });
  for (const option of options) {
    const isBetter = drop - option.loss >= 2;
    const isClose = Math.abs(drop - option.loss) < 2;
    const value = isBetter ? t`C’était mieux pour lui.` : isClose ? t`Aussi bon.` : t`Un peu moins bon.`;
    steps.push({
      fen: option.move.after,
      last: option.move,
      title: t`À la place : ${spoken(option.move.san)}`,
      text: `${capital(sentence(option.move))} ${value}`,
      arrows: targetArrows(option.move),
    });
  }
  return steps;
}

/** Combien de fois ce coup a été joué contre l'utilisateur dans la même position. */
export function facedIn(replies, move) {
  const sans = replies.get(positionKey(move.before)) || [];
  return { count: sans.filter((san) => san === move.san).length, total: sans.length };
}
