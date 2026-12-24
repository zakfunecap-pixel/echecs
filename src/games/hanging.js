// « Pièces en prise » : dans des positions de ses propres parties, toucher toutes les pièces qu'on peut gagner.
import { Chess } from '../../vendor/chess.js';
import { games } from '../state.js';
import { plies } from '../chess/analysis.js';
import { t } from '../i18n.js';

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const SECONDS = 60;
const PENALTY = 3;
const FIRST_PLY = 10;

const withTurn = (fen, turn) => {
  const parts = fen.split(' ');
  return [parts[0], turn, parts[2], '-', ...parts.slice(4)].join(' ');
};

/**
 * Pièces des deux camps (sans les pions) qu'une prise fait gagner : personne ne les protège, ou celui qui les
 * attaque vaut moins qu'elles.
 * @returns {{square: string, from: string, color: 'w'|'b'}[]|null} null si un roi est en échec : tout change alors
 */
export function hangingPieces(fen) {
  const found = new Map();
  for (const attacker of ['w', 'b']) {
    let chess;
    try {
      chess = new Chess(withTurn(fen, attacker));
    } catch {
      return null; // l'autre roi est en échec
    }
    if (chess.isCheck()) return null;
    for (const move of chess.moves({ verbose: true })) {
      if (!move.captured || move.captured === 'p' || found.has(move.to)) continue;
      const isCheaper = VALUE[move.piece] < VALUE[move.captured];
      chess.move(move);
      const isProtected = chess.moves({ verbose: true }).some(({ to }) => to === move.to);
      chess.undo();
      if (isCheaper || !isProtected) {
        found.set(move.to, { square: move.to, from: move.from, color: attacker === 'w' ? 'b' : 'w' });
      }
    }
  }
  return [...found.values()];
}

/** Une position au hasard, avec une à trois pièces en prise. */
function pickPosition(list, used) {
  for (let tries = 0; tries < 400; tries++) {
    const game = list[Math.floor(Math.random() * list.length)];
    const moves = plies(game);
    if (moves.length <= FIRST_PLY) continue;
    const ply = FIRST_PLY + Math.floor(Math.random() * (moves.length - FIRST_PLY));
    const key = `${game.id}-${ply}`;
    if (used.has(key)) continue;
    const fen = moves[ply].after;
    const targets = hangingPieces(fen);
    if (!targets?.length || targets.length > 3) continue;
    used.add(key);
    return { fen, targets, flip: game.side === 'b' };
  }
  return null;
}

export default {
  id: 'prise',
  icon: 'hunt',
  isTimed: true,
  name: t`Pièces en prise`,
  short: t`Repère ce qui est gratuit, dans tes parties`,
  rule: t`Touche toutes les pièces qu’on peut prendre et gagner, blanches ou noires, sauf les pions. Tu as une minute. Une erreur coûte 3 secondes.`,

  async start(ctx) {
    const list = [...games.values()].filter(({ pgn }) => pgn);
    const used = new Set();
    let position = null;
    let found = new Set();
    let score = 0;
    let isLocked = false;
    const extra = list.length > 4 ? [] : await ctx.somePositions();

    const draw = (arrows = []) =>
      ctx.draw({ fen: position.fen, flip: position.flip, arrows, marked: [...found] });
    const next = () => {
      position = list.length > 4 ? pickPosition(list, used) : nextExtra();
      if (!position) return ctx.finish(score, '', `<p>${t`Bonnes réponses`}</p>`);
      found = new Set();
      isLocked = false;
      draw();
      ask();
    };
    const nextExtra = () => {
      while (extra.length) {
        const fen = extra.pop();
        const targets = hangingPieces(fen);
        if (targets?.length && targets.length < 4) return { fen, targets, flip: fen.includes(' b ') };
      }
      return null;
    };
    const ask = () => {
      const left = position.targets.length - found.size;
      ctx.say(
        left > 1 ? t`Il y a ${left} pièces à prendre` : t`Il y a une pièce à prendre`,
        t`Touche-la, blanche ou noire.`,
      );
    };
    ctx.clock(SECONDS, () => ctx.finish(score, '', `<p>${t`Bonnes réponses`}</p>`));
    ctx.score(0);
    next();
    return {
      tap(square) {
        if (isLocked || found.has(square)) return;
        const target = position.targets.find((item) => item.square === square);
        if (!target) {
          const chess = new Chess(position.fen);
          if (!chess.get(square)) return;
          ctx.addTime(-PENALTY);
          ctx.miss();
          ctx.say(
            t`Non`,
            chess.get(square).type === 'p'
              ? t`Les pions ne comptent pas.`
              : t`Celle-là est à l’abri : personne ne l’attaque, ou elle est bien protégée.`,
            'bad',
          );
          ctx.shake(square);
          return;
        }
        found.add(square);
        ctx.score(++score);
        ctx.hit();
        draw([{ from: target.from, to: square }]);
        if (found.size < position.targets.length) return ask();
        isLocked = true;
        ctx.say(t`Oui !`, t`La flèche montre qui peut la prendre.`, 'good');
        ctx.later(next, 700);
      },
    };
  },
};
