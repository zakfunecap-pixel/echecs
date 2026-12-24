// Dessin de l'échiquier.
import { $ } from './dom.js';
import { t } from './i18n.js';
import { slideTime } from './data/speed.js';
import { moveSound } from './fun.js';
import { KIND } from './chess/words.js';

const FILES = 'abcdefgh';

/** Charge les dessins des pièces une fois ; l'échiquier les réutilise avec <use href="#wk">. */
export async function loadPieces() {
  const text = await (await fetch('vendor/pieces.svg')).text();
  const holder = document.createElement('div');
  holder.hidden = true;
  holder.innerHTML = text.slice(text.indexOf('<svg'));
  document.body.append(holder);
}

/** Pièces d'une position FEN : 64 cases de a8 à h1, « wk », « bp »… ou vide. */
function piecesOf(fen) {
  const squares = [];
  for (const char of fen.split(' ')[0].replaceAll('/', '')) {
    if (+char) squares.push(...Array(+char).fill(''));
    else squares.push((char === char.toUpperCase() ? 'w' : 'b') + char.toLowerCase());
  }
  return squares;
}

/** Rôle d'une flèche : sa couleur, et ce que dit la légende. */
const ARROWS = {
  best: { color: '#00a896', label: t`Le meilleur coup` },
  bad: { color: '#e5383b', label: t`Ton coup` },
  reply: { color: '#f59f00', label: t`Sa réponse` },
  plan: { color: '#3a86ff', label: t`Le coup envisagé` },
  danger: { color: '#8a3ffc', label: t`Ce qu'il prépare` },
};

function arrowSvg({ from, to, role = 'best' }, flip) {
  const center = (square) => {
    const x = FILES.indexOf(square[0]);
    const y = 8 - square[1];
    return flip ? [7.5 - x, 7.5 - y] : [x + 0.5, y + 0.5];
  };
  const [x1, y1] = center(from);
  const [x2, y2] = center(to);
  const length = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  // Base de la pointe, un peu avant le centre de la case d'arrivée.
  const bx = x2 - ux * 0.42;
  const by = y2 - uy * 0.42;
  const line = `x1="${x1 + ux * 0.25}" y1="${y1 + uy * 0.25}" x2="${bx}" y2="${by}"`;
  const head =
    `M${x2} ${y2}` + `L${bx - uy * 0.25} ${by + ux * 0.25}` + `L${bx + uy * 0.25} ${by - ux * 0.25}Z`;
  const { color } = ARROWS[role];
  return `
    <g opacity=".92" data-arrow="${role}" data-move="${from}${to}" stroke-linejoin="round">
      <g fill="#fff" stroke="#fff"><line ${line} stroke-width=".25"/><path stroke-width=".08" d="${head}"/></g>
      <g fill="${color}" stroke="${color}"><line ${line} stroke-width=".17"/><path stroke="none" d="${head}"/></g>
    </g>`;
}

/** Légende des flèches affichées, à placer près de l'échiquier. */
export const arrowLegend = (arrows) =>
  arrows.length
    ? `<p class="legend">${[...new Map(arrows.map((item) => [item.label || item.role, item])).values()] // une fois chacune
        .map(
          ({ role = 'best', label }) =>
            `<span><i style="background:${ARROWS[role].color}"></i>${label || ARROWS[role].label}</span>`,
        )
        .join('')}</p>`
    : '';

const OWN_SLIDE = 220; // ms : l'utilisateur sait déjà où va le coup qu'il vient de jouer
const QUICK_SLIDE = 350; // coups qui s'enchaînent vite, ou partie à la pendule
const SLIDE_START = 120; // la pièce se soulève d'abord : l'œil la trouve avant qu'elle parte
const LIFT = 1.18; // taille de la pièce au milieu du trajet

const shown = new WeakMap(); // dernière position dessinée dans chaque conteneur, et le glissement en cours

const played = new WeakMap(); // échiquiers où l'utilisateur vient de jouer : 'dropped' (pièce posée) ou 'tapped'

/** Le prochain coup dessiné est celui de l'utilisateur. Posée au doigt, la pièce est déjà arrivée. */
export const markOwnMove = (element, isDropped = false) =>
  played.set(element, isDropped ? 'dropped' : 'tapped');

/** Pièces qui bougent pendant un coup : une seule, sauf au roque, où la tour suit le roi. */
function pathsOf({ from, to, flags = '' }) {
  const rank = from[1];
  if (flags.includes('k'))
    return [
      { from, to },
      { from: `h${rank}`, to: `f${rank}` },
    ];
  if (flags.includes('q'))
    return [
      { from, to },
      { from: `a${rank}`, to: `d${rank}` },
    ];
  return [{ from, to }];
}

/**
 * Fait glisser les pièces déjà posées sur leur case d'arrivée.
 * Le réglage « Réduire les animations » n'y change rien : sans ce déplacement, on ne sait plus ce qui a été joué.
 */
function slide(element, { paths, flip, duration, start }) {
  const sign = flip ? -1 : 1;
  const isSlow = duration > QUICK_SLIDE;
  for (const { from, to } of paths) {
    const square = element.querySelector(`[data-s="${to}"]`);
    const piece = square.querySelector('svg');
    const x = sign * (FILES.indexOf(from[0]) - FILES.indexOf(to[0]));
    const y = sign * (to[1] - from[1]);
    square.style.zIndex = 2; // passe au-dessus des autres pièces
    const timing = { duration, delay: isSlow ? SLIDE_START : 0, fill: 'backwards', easing: 'ease-in-out' };
    const moves = [
      piece?.animate([{ transform: `translate(${100 * x}%, ${100 * y}%)` }, { transform: 'none' }], timing),
      isSlow && piece?.animate({ scale: [1, LIFT, 1] }, { duration: duration + SLIDE_START }),
    ];
    // Redessiné en route (avis du moteur, texte qui change) : le glissement reprend là où il en était.
    for (const move of moves) if (move) move.currentTime = performance.now() - start;
  }
}

/** Anime le passage d'une position à la suivante, ou à la précédente. */
function animate(element, { fen, last, flip, isQuick }) {
  const before = shown.get(element);
  const now = { fen, last, sliding: null };
  shown.set(element, now);
  if (!before) return;
  if (before.fen === fen) now.sliding = before.sliding;
  else {
    const own = played.get(element);
    played.delete(element);
    const duration = own ? OWN_SLIDE : isQuick ? QUICK_SLIDE : slideTime();
    const start = performance.now();
    if (last?.after === fen && last.before === before.fen) {
      moveSound(last);
      if (own !== 'dropped') now.sliding = { paths: pathsOf(last), duration, start };
    } else if (before.last?.before === fen && before.last.after === before.fen) {
      const paths = pathsOf(before.last).map(({ from, to }) => ({ from: to, to: from }));
      now.sliding = { paths, duration: Math.min(duration, QUICK_SLIDE), start }; // en arrière : on connaît déjà
    }
  }
  const { sliding } = now;
  if (sliding && performance.now() - sliding.start < sliding.duration + SLIDE_START)
    slide(element, { ...sliding, flip });
}

/**
 * Dessine une position, et fait glisser la pièce si l'on vient de la position voisine. Chaque case porte data-s="e4" pour être retrouvée ou touchée.
 * @param {object} options
 * @param {HTMLElement} [options.element] conteneur, l'échiquier d'analyse par défaut
 * @param {string} options.fen position
 * @param {{from: string, to: string}} [options.last] dernier coup, surligné
 * @param {boolean} [options.bad] surligne le dernier coup en rouge
 * @param {{from: string, to: string}} [options.arrow] flèche verte
 * @param {{from: string, to: string, role?: string, label?: string}[]} [options.arrows] flèches, voir ARROWS
 * @param {string} [options.grade] note du dernier coup, en pastille sur sa case, voir KIND
 * @param {boolean} [options.isQuick] pièces plus rapides, quand les coups s'enchaînent
 * @param {boolean} [options.flip] vue du côté des noirs
 */
export function drawBoard({
  element = $('board'),
  fen,
  last,
  bad,
  arrow,
  arrows = arrow ? [arrow] : [],
  grade,
  isQuick,
  flip,
}) {
  const pieces = piecesOf(fen);
  let html = '';
  for (let i = 0; i < 64; i++) {
    const index = flip ? 63 - i : i;
    const x = index % 8;
    const y = index >> 3;
    const name = FILES[x] + (8 - y);
    const classes = [];
    if ((x + y) % 2) classes.push('d');
    if (last && (last.from === name || last.to === name)) classes.push('hl', ...(bad ? ['bad'] : []));
    html += `<div data-s="${name}" class="${classes.join(' ')}">`;
    if (i % 8 === 0) html += `<em class="k">${8 - y}</em>`;
    if (i > 55) html += `<em class="f">${FILES[x]}</em>`;
    if (pieces[index]) html += `<svg viewBox="0 0 40 40"><use href="#${pieces[index]}"/></svg>`;
    if (KIND[grade] && last?.to === name)
      html += `<b class="grade ${grade}" title="${KIND[grade].text}">${KIND[grade].badge}</b>`;
    html += '</div>';
  }
  const drawn = arrows.map((item) => arrowSvg(item, flip)).join('');
  element.innerHTML = html + (drawn && `<svg viewBox="0 0 8 8">${drawn}</svg>`);
  animate(element, { fen, last, flip, isQuick });
}
