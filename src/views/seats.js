// Les deux joueurs, autour de l'échiquier : l'adversaire au-dessus, l'utilisateur en dessous, chacun avec les
// pièces qu'il a prises et sa pendule.
import { esc, icon } from '../dom.js';
import { t } from '../i18n.js';

const VALUE = { q: 9, r: 5, b: 3, n: 3, p: 1 };
const LOW_TIME = 20; // secondes : la pendule passe au rouge

const countsOf = (fen) => {
  const counts = {};
  for (const char of fen.split(' ')[0].replace(/[\d/]/g, '')) counts[char] = (counts[char] || 0) + 1;
  return counts;
};

/** Pièces de `color` disparues depuis `start`, de la dame aux pions. */
function lostBy(color, start, fen) {
  const letterOf = (piece) => (color === 'w' ? piece.toUpperCase() : piece);
  const [before, now] = [countsOf(start), countsOf(fen)];
  return Object.keys(VALUE).flatMap((piece) => {
    const letter = letterOf(piece);
    return Array(Math.max(0, (before[letter] || 0) - (now[letter] || 0))).fill(piece);
  });
}

/** Avance en matériel de `color`, en points (un pion vaut 1). */
function leadOf(color, fen) {
  let lead = 0;
  for (const [letter, count] of Object.entries(countsOf(fen))) {
    const isMine = (letter === letter.toUpperCase()) === (color === 'w');
    lead += (isMine ? 1 : -1) * count * (VALUE[letter.toLowerCase()] || 0);
  }
  return lead;
}

/** « 4:09 », et les dixièmes dans les vingt dernières secondes. */
function clockText(seconds) {
  if (seconds < LOW_TIME) return `0:${(Math.floor(seconds * 10) / 10).toFixed(1).padStart(4, '0')}`;
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

/**
 * @param {object} seat
 * @param {'w'|'b'} seat.color
 * @param {string} seat.name
 * @param {string|number} [seat.rating]
 * @param {boolean} [seat.isComputer]
 * @param {string} [seat.face] dessin d'un personnage, à la place de l'icône
 * @param {string} seat.start position de départ, pour savoir ce qui a été pris
 * @param {string} seat.fen position affichée
 * @param {number|null} [seat.seconds] temps restant, null sans pendule
 */
export function seatHtml({
  color,
  name,
  rating = '',
  isComputer = false,
  face = '',
  start,
  fen,
  seconds = null,
}) {
  const other = color === 'w' ? 'b' : 'w';
  const taken = lostBy(other, start, fen);
  const lead = leadOf(color, fen);
  const pieces = taken.map((piece, i) => {
    const isNew = i && piece !== taken[i - 1]; // un petit espace entre deux sortes de pièces
    return `<svg viewBox="0 0 40 40"${isNew ? ' class="gap"' : ''}><use href="#${other}${piece}"/></svg>`;
  });
  return `
    <span class="face ${color}">${face || icon(isComputer ? 'robot' : 'person')}</span>
    <span class="id"><b>${esc(name)}</b> <small>${esc(rating)}</small></span>
    <span class="taken" role="img" aria-label="${t`Pièces prises : ${taken.length}`}">${pieces.join('')}${lead > 0 ? `<em>+${lead}</em>` : ''}</span>
    ${seconds == null ? '' : `<time class="${timeClass(seconds)}">${clockText(seconds)}</time>`}`;
}

const timeClass = (seconds) => (seconds < LOW_TIME ? 'low' : '');

/** Met à jour une pendule sans redessiner le reste. */
export function drawClock(seat, seconds, isRunning) {
  const time = seat.querySelector('time');
  if (!time) return;
  time.textContent = clockText(seconds);
  time.className = `${timeClass(seconds)}${isRunning ? ' run' : ''}`;
}
