// Dessin de l'échiquier.
import { $ } from './dom.js';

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

function arrowSvg({ from, to }, flip) {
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
  const head =
    `M${x2} ${y2}` + `L${bx - uy * 0.25} ${by + ux * 0.25}` + `L${bx + uy * 0.25} ${by - ux * 0.25}Z`;
  return `
    <svg viewBox="0 0 8 8">
      <g fill="#00a896" stroke="#00a896" opacity=".88">
        <line x1="${x1 + ux * 0.25}" y1="${y1 + uy * 0.25}" x2="${bx}" y2="${by}" stroke-width=".17"/>
        <path stroke="none" d="${head}"/>
      </g>
    </svg>`;
}

/**
 * Dessine une position. Chaque case porte data-s="e4" pour être retrouvée ou touchée.
 * @param {object} options
 * @param {HTMLElement} [options.element] conteneur, l'échiquier d'analyse par défaut
 * @param {string} options.fen position
 * @param {{from: string, to: string}} [options.last] dernier coup, surligné
 * @param {boolean} [options.bad] surligne le dernier coup en rouge
 * @param {{from: string, to: string}} [options.arrow] flèche verte
 * @param {boolean} [options.flip] vue du côté des noirs
 */
export function drawBoard({ element = $('board'), fen, last, bad, arrow, flip }) {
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
    html += '</div>';
  }
  element.innerHTML = html + (arrow ? arrowSvg(arrow, flip) : '');
}
