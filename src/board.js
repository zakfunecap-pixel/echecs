// Dessin de l'échiquier.
import { $ } from './dom.js';
import { t } from './i18n.js';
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

const SLIDE = { calm: 500, quick: 220 }; // ms : pour suivre une explication, ou pour jouer

const shown = new WeakMap(); // dernière position dessinée dans chaque conteneur

const dropped = new WeakSet(); // échiquiers où l'utilisateur vient de poser la pièce lui-même

/** Le prochain coup a été joué en faisant glisser la pièce : elle est déjà arrivée. */
export const skipSlide = (element) => dropped.add(element);

/** Fait glisser la pièce posée en `to`, depuis `from`. */
function slide(element, { from, to }, flip, duration) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const square = element.querySelector(`[data-s="${to}"]`);
  const sign = flip ? -1 : 1;
  const x = sign * (FILES.indexOf(from[0]) - FILES.indexOf(to[0]));
  const y = sign * (to[1] - from[1]);
  square.style.zIndex = 2; // passe au-dessus des autres pièces
  square
    .querySelector('svg')
    ?.animate([{ transform: `translate(${100 * x}%, ${100 * y}%)` }, { transform: 'none' }], {
      duration,
      easing: 'ease-in-out',
    });
}

/** Anime le passage d'une position à la suivante, ou à la précédente. */
function animate(element, { fen, last, flip, isQuick }) {
  const before = shown.get(element);
  shown.set(element, { fen, last });
  if (!before) return;
  const duration = isQuick ? SLIDE.quick : SLIDE.calm;
  if (last?.after === fen && last.before === before.fen) {
    moveSound(last);
    if (!dropped.delete(element)) slide(element, last, flip, duration);
  } else if (before.last?.before === fen && before.last.after === before.fen) {
    slide(element, { from: before.last.to, to: before.last.from }, flip, duration);
  }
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
 * @param {boolean} [options.isQuick] pièces plus rapides, pendant une partie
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
