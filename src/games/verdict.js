// « Qui est mieux ? » : juger d'un coup d'œil des positions de ses propres parties, déjà étudiées par le moteur.
import { plies, whiteChances } from '../chess/analysis.js';
import { analysisOf } from '../chess/evaluations.js';
import { analyses, games } from '../state.js';
import { t } from '../i18n.js';

const ROUNDS = 10;
const LEVELLED = 14; // points de chances autour de 50 : la position est à égalité
const CLEAR = 24; // au-delà, un camp est nettement mieux ; entre les deux, trop discutable pour être demandé
const FIRST_PLY = 12;

const answerOf = (evaluation) => {
  const gap = whiteChances(evaluation) - 50;
  return Math.abs(gap) < LEVELLED ? 'even' : Math.abs(gap) < CLEAR ? '' : gap > 0 ? 'white' : 'black';
};

/** Positions tirées des parties analysées, sans mat en vue. */
function ownRounds() {
  const list = [...games.values()].filter(({ id }) => analyses.has(id));
  const rounds = [];
  for (let tries = 0; tries < 600 && list.length && rounds.length < ROUNDS; tries++) {
    const game = list[Math.floor(Math.random() * list.length)];
    const moves = plies(game);
    const ply = FIRST_PLY + Math.floor(Math.random() * Math.max(1, moves.length - FIRST_PLY));
    const evaluation = analyses.get(game.id).evs[ply + 1];
    if (!moves[ply] || !evaluation || evaluation.mate != null || evaluation.over) continue;
    const answer = answerOf(evaluation);
    // Autant d'égalités que d'avantages, sinon on finit par répondre toujours la même chose.
    if (!answer || rounds.filter((round) => round.answer === answer).length > ROUNDS / 3) continue;
    rounds.push({ fen: moves[ply].after, last: moves[ply], evaluation, answer });
  }
  return rounds;
}

async function otherRounds(ctx) {
  const rounds = [];
  for (const fen of (await ctx.somePositions()).slice(0, 3 * ROUNDS)) {
    if (rounds.length === ROUNDS) break;
    const evaluation = await analysisOf(fen).catch(() => null);
    if (!evaluation) break;
    const answer = answerOf(evaluation);
    if (answer) rounds.push({ fen, evaluation, answer });
  }
  return rounds;
}

export default {
  id: 'avis',
  icon: 'chart',
  name: t`Qui est mieux ?`,
  short: t`Juge la position comme un grand joueur`,
  rule: t`Dix positions. Qui a le plus de chances de gagner : les Blancs, les Noirs, ou personne ? Compte les pièces, puis regarde les rois.`,

  async start(ctx) {
    ctx.say(t`Un instant…`);
    let rounds = ownRounds();
    if (rounds.length < ROUNDS) rounds = await otherRounds(ctx);
    let index = 0;
    let score = 0;
    let isAnswered = false;
    const show = () => {
      if (index >= rounds.length) return ctx.finish(score, t`${score} sur ${rounds.length}`);
      isAnswered = false;
      const { fen, last } = rounds[index];
      ctx.draw({ fen, last });
      ctx.bar(`<strong>${index + 1} / ${rounds.length}</strong><span>${t`Justes : ${score}`}</span>`);
      ctx.say(t`Qui est mieux ?`, fen.includes(' w ') ? t`Aux Blancs de jouer.` : t`Aux Noirs de jouer.`);
      ctx.buttons([
        ['white', t`Blancs`],
        ['even', t`Égalité`],
        ['black', t`Noirs`],
      ]);
    };
    show();
    return {
      act(name) {
        if (name === 'next') {
          index++;
          return show();
        }
        if (isAnswered || !['white', 'even', 'black'].includes(name)) return;
        isAnswered = true;
        const { answer, evaluation } = rounds[index];
        const isRight = name === answer;
        if (isRight) score++;
        ctx[isRight ? 'hit' : 'miss']();
        const white = Math.round(whiteChances(evaluation));
        const truth = {
          white: t`Les Blancs sont mieux.`,
          black: t`Les Noirs sont mieux.`,
          even: t`La position est équilibrée.`,
        }[answer];
        ctx.say(
          isRight ? t`Bien vu !` : t`Non`,
          `${truth} ${t`Chances : Blancs ${white} %, Noirs ${100 - white} %.`}`,
          isRight ? 'good' : 'bad',
        );
        ctx.buttons([['next', index + 1 < rounds.length ? t`Suivante` : t`Voir mon résultat`, 'main']]);
      },
    };
  },
};
