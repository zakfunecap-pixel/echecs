// « Parties de légende » : la partie se déroule, et il faut trouver les coups du vainqueur.
import { Chess } from '../../vendor/chess.js';
import { spoken } from '../chess/words.js';
import { sentence } from '../chess/why.js';
import { pace } from '../data/speed.js';
import { esc, plural } from '../dom.js';
import { t } from '../i18n.js';
import { LEGENDS } from './legendGames.js';

const QUICK = 420; // ms par coup avant le premier à deviner

export default {
  id: 'legende',
  icon: 'book',
  name: t`Parties de légende`,
  short: t`Trouve les coups des champions`,
  rule: t`Choisis une partie célèbre. Elle se déroule toute seule, puis c’est à toi de trouver les coups du vainqueur.`,

  /** Choix de la partie, à la place de l'écran de départ. */
  menu: ({ done = {} }) => `
    <div class="group">${LEGENDS.map(
      ({ id, name, who, year, hook }) => `
        <button class="row" data-go="jeu-legende-${id}">
          <span class="badge"><b>${String(year).slice(0, 2)}<br>${String(year).slice(2)}</b></span>
          <span><strong>${name}</strong><small dir="auto">${esc(who)}</small><small>${hook}</small></span>
          <span class="end">${done[id] ? `<b class="good">${done[id]}</b>` : ''}</span>
        </button>`,
    ).join('')}</div>`,

  start(ctx, id) {
    const legend = LEGENDS.find((candidate) => candidate.id === id);
    if (!legend) return null;
    const { name, side, from, to = 99, moves: line, story } = legend;
    const chess = new Chess();
    const moves = line.split(' ');
    let right = 0;
    let asked = 0;
    let misses = 0;
    let last = null;
    let isAsking = false;
    let arrow = null;

    const draw = (isQuick = false) =>
      ctx.draw({ fen: chess.fen(), last, flip: side === 'b', arrows: arrow ? [arrow] : [], isQuick });
    const step = () => {
      const count = chess.history().length;
      if (count === moves.length) return end();
      const number = Number(chess.fen().split(' ')[5]);
      if (chess.turn() === side && number >= from && number <= to) return ask();
      last = chess.move(moves[count]);
      ctx.bar(`<strong>${name}</strong><span>${t`Coup ${number}`}</span>`);
      draw(number < from);
      ctx.later(step, number < from ? QUICK : pace());
      return undefined;
    };
    const ask = () => {
      isAsking = true;
      misses = 0;
      arrow = null;
      draw();
      const answer = last ? t`Il vient de jouer ${spoken(last.san)}.` : '';
      ctx.say(t`Trouve le coup`, answer);
      ctx.buttons([
        ['hint', t`Indice`],
        ['show', t`Voir le coup`],
      ]);
    };
    const wanted = () => new Chess(chess.fen()).move(moves[chess.history().length]);
    /** Joue le coup de la partie, dit ce qu'il fait, puis continue. */
    const reveal = (isFound) => {
      isAsking = false;
      asked++;
      if (isFound && !misses) right++;
      const previous = last;
      last = chess.move(moves[chess.history().length]);
      arrow = null;
      draw();
      ctx.say(isFound ? t`C’est ça !` : t`Le coup joué`, sentence(last, previous), isFound ? 'good' : '');
      ctx.buttons([]);
      ctx.later(step, pace() * 1.4);
    };
    const end = () => {
      ctx.save({ done: { ...ctx.saved.done, [id]: `${right}/${asked}` } });
      ctx.win(5 * right);
      ctx.finish(null, t`${right} coup${plural(right)} de champion sur ${asked}`, `<p>${story}</p>`, [
        ['menu', t`Autres parties`],
        ['watch', t`La revoir`],
        ['again', t`Recommencer`, 'main'],
      ]);
    };
    ctx.say(name, t`Regarde l’ouverture, ton tour arrive au coup ${from}.`);
    ctx.buttons([['skip', t`Aller à mon tour`, 'main']]);
    draw();
    step();
    return {
      position: () => new Chess(chess.fen()),
      side: () => (isAsking ? side : null),
      move(move) {
        const goal = wanted();
        const played = new Chess(chess.fen()).move(move);
        if (played.lan === goal.lan || played.san.endsWith('#')) {
          ctx.hit();
          if (played.lan !== goal.lan) moves.splice(chess.history().length, moves.length, played.san);
          reveal(true);
          return;
        }
        misses++;
        ctx.miss();
        draw();
        if (misses > 1) {
          arrow = { from: goal.from, to: goal.to };
          draw();
          ctx.say(t`Joue la flèche verte`, t`C’est le coup de la partie.`, 'bad');
        } else ctx.say(t`Pas celui-là`, t`Le champion a trouvé autre chose. Encore un essai.`, 'bad');
      },
      act(action) {
        if (action === 'skip') {
          ctx.stopLater();
          while (Number(chess.fen().split(' ')[5]) < from || chess.turn() !== side)
            last = chess.move(moves[chess.history().length]);
          ctx.bar(`<strong>${name}</strong><span>${t`Coup ${from}`}</span>`);
          ask();
        } else if (action === 'hint' && isAsking) {
          misses = Math.max(misses, 1);
          ctx.draw({ fen: chess.fen(), last, flip: side === 'b', marked: [wanted().from] });
          ctx.say(t`Trouve le coup`, t`Joue la pièce surlignée.`);
        } else if (action === 'show' && isAsking) {
          misses = 2;
          reveal(false);
        } else if (action === 'watch') location.hash = `legende-${id}`;
      },
    };
  },
};
