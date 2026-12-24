// « Les cases » : trouver une case d'après son nom, le plus vite possible.
import { t } from '../i18n.js';

const FILES = 'abcdefgh';
const SECONDS = 30;
const PENALTY = 2;
const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';

export default {
  id: 'cases',
  icon: 'grid',
  isTimed: true,
  name: t`Les cases`,
  short: t`Apprends le nom des cases en jouant`,
  rule: t`Une case s’affiche en grand, comme « e4 » : la lettre donne la colonne, le chiffre la rangée. Touche-la. Trente secondes. À partir de dix, les repères disparaissent.`,

  start(ctx) {
    const flip = Math.random() < 0.5;
    let wanted = '';
    let score = 0;
    const next = () => {
      const before = wanted;
      while (wanted === before)
        wanted = FILES[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8));
      ctx.draw({ fen: EMPTY, flip, isBlind: score >= 10 });
      ctx.say(
        `<span class="wanted">${wanted}</span>`,
        flip ? t`Tu regardes du côté des noirs.` : t`Tu regardes du côté des blancs.`,
      );
    };
    ctx.clock(SECONDS, () => ctx.finish(score, '', `<p>${t`Bonnes réponses`}</p>`));
    ctx.score(0);
    next();
    return {
      tap(square) {
        if (square !== wanted) {
          ctx.addTime(-PENALTY);
          ctx.miss();
          ctx.shake(square);
          return;
        }
        ctx.score(++score);
        ctx.hit();
        next();
      },
    };
  },
};
