// « Mémoire » : regarder une position quelques secondes, puis retrouver où était chaque pièce.
import { pieceName } from '../chess/words.js';
import { t } from '../i18n.js';

const FILES = 'abcdefgh';
const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';
const LIVES = 3;
const LOOK = 3000; // ms, plus un peu de temps par pièce
const PER_PIECE = 700;

/** Pièces d'une position : { square, color, piece }. */
function piecesIn(fen) {
  const list = [];
  fen
    .split(' ')[0]
    .split('/')
    .forEach((row, y) => {
      let x = 0;
      for (const char of row) {
        if (+char) x += +char;
        else {
          const isWhite = char === char.toUpperCase();
          list.push({ square: FILES[x++] + (8 - y), color: isWhite ? 'w' : 'b', piece: char.toLowerCase() });
        }
      }
    });
  return list;
}

function fenWith(list) {
  const at = new Map(
    list.map((item) => [item.square, item.color === 'w' ? item.piece.toUpperCase() : item.piece]),
  );
  const rows = Array.from({ length: 8 }, (_, y) => {
    const row = [...FILES].map((file) => at.get(file + (8 - y)) || '1').join('');
    return row.replace(/1+/g, (empty) => empty.length);
  });
  return `${rows.join('/')} w - - 0 1`;
}

const shuffled = (list) =>
  list
    .map((item) => [Math.random(), item])
    .sort((a, b) => a[0] - b[0])
    .map(([, item]) => item);
const labelOf = ({ piece, color }) =>
  color === 'w'
    ? t`${pieceName(piece.toUpperCase())}, camp blanc`
    : t`${pieceName(piece.toUpperCase())}, camp noir`;

export default {
  id: 'memoire',
  icon: 'memory',
  name: t`Mémoire`,
  short: t`Retiens où sont les pièces`,
  rule: t`Regarde bien la position : les pièces vont disparaître. Touche ensuite la case de chacune. Une pièce de plus à chaque tour, trois erreurs permises.`,

  async start(ctx) {
    const positions = await ctx.somePositions();
    let level = 0;
    let lives = LIVES;
    let pieces = [];
    let placed = [];
    let isHidden = false;

    const bar = () =>
      ctx.bar(
        `<strong>${t`${level + 3} pièces`}</strong><span class="lives">${Array.from({ length: LIVES }, (_, i) => `<i class="${i < LIVES - lives ? 'lost' : ''}"></i>`).join('')}</span>`,
      );
    const ask = () => {
      const wanted = pieces[placed.length];
      ctx.draw({ fen: fenWith(placed) });
      ctx.say(
        `<svg class="asked" viewBox="0 0 40 40" role="img" aria-label="${labelOf(wanted)}"><use href="#${wanted.color}${wanted.piece}"/></svg>`,
        t`Elle était où ? Touche sa case.`,
      );
    };
    const next = () => {
      const all = shuffled(piecesIn(positions[Math.floor(Math.random() * positions.length)]));
      pieces = all.slice(0, level + 3);
      placed = [];
      isHidden = false;
      ctx.draw({ fen: fenWith(pieces) });
      bar();
      ctx.say(t`Regarde bien…`, t`${pieces.length} pièces à retenir.`);
      ctx.buttons([['ready', t`C’est retenu`, 'main']]);
      ctx.later(hide, LOOK + PER_PIECE * pieces.length);
    };
    const hide = () => {
      if (isHidden) return;
      isHidden = true;
      ctx.buttons([]);
      ask();
    };
    next();
    return {
      act: (name) => name === 'ready' && hide(),
      tap(square) {
        if (!isHidden || placed.some((item) => item.square === square)) return;
        const wanted = pieces[placed.length];
        // Deux tours blanches se valent : l'une ou l'autre case est juste.
        const same = pieces.findIndex(
          (item, i) =>
            i >= placed.length &&
            item.square === square &&
            item.color === wanted.color &&
            item.piece === wanted.piece,
        );
        if (same < 0) {
          lives--;
          ctx.miss();
          bar();
          if (lives) return ctx.shake(square);
          isHidden = false;
          ctx.draw({ fen: fenWith(pieces), marked: [wanted.square] });
          ctx.say(t`Elle était là`, t`La case surlignée.`, 'bad');
          ctx.later(() => ctx.finish(level, '', `<p>${t`Manches réussies`}</p>`), 1800);
          return;
        }
        [pieces[placed.length], pieces[same]] = [pieces[same], pieces[placed.length]];
        placed.push(pieces[placed.length]);
        ctx.hit();
        if (placed.length < pieces.length) return ask();
        level++;
        isHidden = false;
        ctx.draw({ fen: fenWith(pieces) });
        ctx.say(t`Tout juste !`, t`Une pièce de plus au prochain tour.`, 'good');
        ctx.later(next, 1100);
      },
    };
  },
};
