// « Chasse aux étoiles » : une seule pièce ramasse toutes les étoiles, sans s'arrêter sur une case gardée.
import { t } from '../i18n.js';

const FILES = 'abcdefgh';
const nameOf = (square) => FILES[square % 8] + (8 - (square >> 3));
const indexOf = (name) => FILES.indexOf(name[0]) + 8 * (8 - name[1]);

const STRAIGHT = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const DIAGONAL = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const JUMPS = [
  [1, 2],
  [2, 1],
  [-1, 2],
  [-2, 1],
  [1, -2],
  [2, -1],
  [-1, -2],
  [-2, -1],
];
const MOVES = {
  n: JUMPS,
  b: DIAGONAL,
  r: STRAIGHT,
  q: [...STRAIGHT, ...DIAGONAL],
  k: [...STRAIGHT, ...DIAGONAL],
};

/** Cases atteintes par une pièce ; les autres pièces, noires, lui barrent la route. */
export function reach(piece, from, blocked) {
  const squares = [];
  for (const [dx, dy] of MOVES[piece]) {
    let x = (from % 8) + dx;
    let y = (from >> 3) + dy;
    while (x >= 0 && x < 8 && y >= 0 && y < 8) {
      const square = y * 8 + x;
      if (blocked.has(square)) break;
      squares.push(square);
      if (piece === 'n' || piece === 'k') break;
      x += dx;
      y += dy;
    }
  }
  return squares;
}

/** Cases gardées par une pièce noire. Les pions noirs prennent vers le bas. */
function coveredBy(piece, from, blocked) {
  if (piece !== 'p') return reach(piece, from, blocked);
  const [x, y] = [from % 8, from >> 3];
  return y < 7 ? [x > 0 && from + 7, x < 7 && from + 9].filter(Boolean) : [];
}

/** Case de la pièce noire qui garde `square`, ou undefined. */
function guardOf(enemies, square) {
  const blocked = new Set(enemies.keys());
  return [...enemies].find(([from, piece]) => coveredBy(piece, from, blocked).includes(square))?.[0];
}

/** Toutes les cases gardées par les pièces noires. */
export function guarded(enemies) {
  const blocked = new Set(enemies.keys());
  return new Set([...enemies].flatMap(([from, piece]) => coveredBy(piece, from, blocked)));
}

/** Plus court chemin qui ramasse tout, en nombre de coups, ou null. */
export function shortest(piece, start, stars, enemies) {
  const blocked = new Set(enemies.keys());
  const danger = guarded(enemies);
  const all = (1 << stars.length) - 1;
  const seen = new Set([start * 64]);
  let wave = [[start, 0, null]];
  for (let count = 1; wave.length && count < 20; count++) {
    const following = [];
    for (const step of wave) {
      const [square, mask] = step;
      for (const to of reach(piece, square, blocked)) {
        if (danger.has(to)) continue;
        const star = stars.indexOf(to);
        const next = star < 0 ? mask : mask | (1 << star);
        const key = to * 64 + next;
        if (seen.has(key)) continue;
        seen.add(key);
        const reached = [to, next, step];
        if (next === all) {
          const path = [];
          for (let at = reached; at; at = at[2]) path.unshift(at[0]);
          return path;
        }
        following.push(reached);
      }
    }
    wave = following;
  }
  return null;
}

/** Hasard qui redonne la même étape à chaque fois. */
function seeded(seed) {
  let state = (seed * 2654435761) >>> 0;
  return () => {
    state = (Math.imul(state ^ (state >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    return ((state ^ (state >>> 13)) >>> 0) / 2 ** 32;
  };
}

const HERO = ['r', 'b', 'n', 'q', 'n', 'b', 'r', 'n'];
const GUARDS = ['p', 'n', 'b', 'p', 'r', 'n', 'q'];

/** Étape `level` : de plus en plus d'étoiles et de gardiens. */
export function buildStage(level) {
  const piece = HERO[(level - 1) % HERO.length];
  const starCount = Math.min(5, 2 + Math.floor(level / 4));
  const guardCount = Math.min(6, Math.floor((level + 1) / 2));
  for (let attempt = 0; ; attempt++) {
    const random = seeded(level * 1000 + attempt);
    const free = [...Array(64).keys()];
    const draw = () => free.splice(Math.floor(random() * free.length), 1)[0];
    const start = draw();
    const enemies = new Map();
    // Après beaucoup d'essais sans solution, on enlève des gardiens.
    const guards = Math.max(1, guardCount - Math.floor(attempt / 200));
    for (let i = 0; i < guards; i++) {
      const guard = GUARDS[Math.floor(random() * Math.min(GUARDS.length, 2 + level / 3))];
      const square = draw();
      if (guard !== 'p' || (square > 7 && square < 48)) enemies.set(square, guard);
    }
    const danger = guarded(enemies);
    if (danger.has(start)) continue;
    const reds =
      piece === 'b'
        ? free.filter((square) => ((square >> 3) + square) % 2 === ((start >> 3) + start) % 2)
        : free;
    const safe = reds.filter((square) => !danger.has(square));
    if (safe.length < starCount) continue;
    const stars = Array.from(
      { length: starCount },
      () => safe.splice(Math.floor(random() * safe.length), 1)[0],
    );
    const path = shortest(piece, start, stars, enemies);
    if (path && path.length - 1 >= starCount + (level > 3 ? 1 : 0))
      return { piece, start, stars, enemies, path };
  }
}

function fenOf(piece, square, enemies) {
  let fen = '';
  for (let y = 0; y < 8; y++) {
    let empty = 0;
    for (let x = 0; x < 8; x++) {
      const at = y * 8 + x;
      const letter = at === square ? piece.toUpperCase() : enemies.get(at);
      if (!letter) empty++;
      else {
        fen += `${empty || ''}${letter}`;
        empty = 0;
      }
    }
    fen += `${empty || ''}${y < 7 ? '/' : ''}`;
  }
  return `${fen} w - - 0 1`;
}

const NAME = { r: t`ta tour`, b: t`ton fou`, n: t`ton cavalier`, q: t`ta dame` };

export default {
  id: 'etoiles',
  icon: 'star',
  name: t`Chasse aux étoiles`,
  short: t`Ramasse tout sans te faire prendre`,
  rule: t`Ta pièce blanche ramasse toutes les étoiles. Les pièces noires ne bougent pas, mais gardent des cases : si tu t’y arrêtes, elles te prennent. Le moins de coups possible !`,
  isEndless: true,

  start(ctx) {
    let level = (ctx.saved.best || 0) + 1;
    let stage = null;
    let square = 0;
    let left = [];
    let moves = 0;
    let last = null;
    let isLocked = false;

    const draw = (arrows = []) => {
      const { piece, enemies } = stage;
      const targets = isLocked ? [] : reach(piece, square, new Set(enemies.keys())).map(nameOf);
      ctx.draw({ fen: fenOf(piece, square, enemies), last, arrows, dots: targets, stars: left.map(nameOf) });
      ctx.bar(
        `<strong>${t`Étape ${level}`}</strong><span>${t`${moves} coups, idéal : ${stage.path.length - 1}`}</span>`,
      );
    };
    const open = () => {
      stage ||= buildStage(level);
      square = stage.start;
      left = [...stage.stars];
      moves = 0;
      last = null;
      isLocked = false;
      draw();
      ctx.say(t`Avec ${NAME[stage.piece]}`, t`Touche une case marquée d’un point. Évite les cases gardées.`);
      ctx.buttons([
        ['clear', t`Recommencer`],
        ['show', t`Voir le chemin`],
      ]);
    };
    const advance = () => {
      ctx.save({ best: Math.max(level, ctx.saved.best || 0) });
      level++;
      stage = null;
      open();
    };
    open();
    return {
      tap(name) {
        const to = indexOf(name);
        const { piece, enemies, path } = stage;
        if (isLocked || !reach(piece, square, new Set(enemies.keys())).includes(to)) return;
        last = { from: nameOf(square), to: name };
        square = to;
        moves++;
        const guard = guardOf(enemies, to);
        if (guard !== undefined) {
          isLocked = true;
          draw([{ from: nameOf(guard), to: name, role: 'bad', label: t`Il te prend` }]);
          ctx.miss();
          ctx.say(t`Case gardée !`, t`La flèche rouge montre qui te prend. Recommence l’étape.`, 'bad');
          ctx.later(open, 1800);
          return;
        }
        if (left.includes(to)) {
          left = left.filter((star) => star !== to);
          ctx.hit();
        }
        if (left.length) return draw();
        isLocked = true;
        draw();
        const isIdeal = moves <= path.length - 1;
        ctx.win(isIdeal ? 10 : 0);
        ctx.say(
          isIdeal ? t`Parfait !` : t`Gagné !`,
          isIdeal
            ? t`Tu as trouvé le chemin le plus court.`
            : t`C’était possible en ${path.length - 1} coups.`,
          'good',
        );
        ctx.buttons([
          ['clear', t`Recommencer`],
          ['next', t`Étape suivante`, 'main'],
        ]);
      },
      act(name) {
        if (name === 'clear') open();
        else if (name === 'next') advance();
        else if (name === 'show') {
          const { path } = stage;
          open();
          isLocked = true;
          draw(
            path
              .slice(1)
              .map((to, i) => ({
                from: nameOf(path[i]),
                to: nameOf(to),
                role: 'plan',
                label: t`Le plus court chemin`,
              })),
          );
          ctx.say(t`Le plus court chemin`, t`Suis les flèches bleues, puis essaie à ton tour.`);
          ctx.buttons([['clear', t`À moi`, 'main']]);
        }
      },
    };
  },
};
