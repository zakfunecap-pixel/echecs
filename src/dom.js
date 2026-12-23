// Petits outils d'affichage communs à tous les écrans.

import { spoken } from './chess/words.js';

export const $ = (id) => document.getElementById(id);

/** À utiliser pour TOUT texte venu de l'extérieur (pseudos, ouvertures…) avant de l'insérer en HTML. */
export const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Icône du jeu dessiné dans index.html. */
export const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;

const STEPS = [
  ['first', 'Aller au début'],
  ['prev', 'Coup précédent'],
  ['next', 'Coup suivant'],
  ['last', 'Aller à la fin'],
];
const STEP_ICONS = { first: 'first', prev: 'back', next: 'next', last: 'last' };

/** Les quatre boutons ⏮ ◀ ▶ ⏭, les mêmes sous chaque échiquier de l'appli. */
export const stepButtons = () =>
  STEPS.map(
    ([step, label]) =>
      `<button data-n="${step}" class="step${step === 'next' ? ' main' : ''}" aria-label="${label}">${icon(STEP_ICONS[step])}</button>`,
  ).join('');

/** Les boutons restent en place d'un coup à l'autre : seul leur état change. */
export function drawSteps(element, { noBack = false, noForward = false, noLast = noForward }) {
  if (!element.childElementCount) element.innerHTML = stepButtons();
  const [first, previous, next, last] = element.children;
  first.disabled = previous.disabled = noBack;
  next.disabled = noForward;
  last.disabled = noLast;
}

/** Nouvelle place après un appui, entre 0 et `count`. */
export const stepTo = (step, index, count) =>
  Math.max(0, Math.min(count, { first: 0, prev: index - 1, next: index + 1, last: count }[step]));

/** @param {(step: 'first'|'prev'|'next'|'last') => void} onStep */
export function initSteps(element, onStep) {
  element.onclick = (event) => {
    const step = event.target.closest('button')?.dataset.n;
    if (step) onStep(step);
  };
}

const HOLD_DELAY = 400; // ms avant que les coups défilent
const HOLD_PACE = 170;

/** Partout : garder le doigt sur ◀ ou ▶ fait défiler les coups, et les flèches du clavier marchent. */
export function initHold() {
  let timer = 0;
  let held = null;
  const release = () => clearTimeout(timer);
  addEventListener('pointerdown', (event) => {
    release();
    held = null;
    const button = event.target.closest?.('.movebar [data-n=prev], .movebar [data-n=next]');
    if (!button) return;
    const repeat = () => {
      if (!button.isConnected) return;
      held = button;
      button.click();
      timer = setTimeout(repeat, HOLD_PACE);
    };
    timer = setTimeout(repeat, HOLD_DELAY);
  });
  for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, release);
  // Le doigt qui se lève après un défilement ne doit pas jouer un coup de plus.
  addEventListener(
    'click',
    (event) => {
      if (!event.isTrusted || !held) return;
      if (held.contains(event.target)) event.stopPropagation();
      held = null;
    },
    true,
  );
  addEventListener('keydown', (event) => {
    const step = { ArrowLeft: 'prev', ArrowRight: 'next' }[event.key];
    if (!step || event.target.closest('textarea,select,input,.dialog')) return;
    const buttons = [...document.querySelectorAll(`.movebar [data-n=${step}]`)];
    buttons.find((button) => button.offsetParent)?.click();
  });
}

export const plural = (count) => (count > 1 ? 's' : '');

export const OUTCOME = { win: 'Gagné', loss: 'Perdu', draw: 'Nulle' };

export const formatDate = (time, month = 'short') =>
  new Date(time).toLocaleDateString('fr-FR', { day: 'numeric', month });

export const formatTime = (time) =>
  new Date(time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export const resultTag = (outcome) => `<span class="res ${outcome}">${OUTCOME[outcome]}</span>`;

/** Coup en image : la pièce et sa case d'arrivée. */
export function moveChip({ san, color }) {
  const castle = san.startsWith('O');
  const piece = castle ? 'k' : /^[KQRBN]/.test(san) ? san[0].toLowerCase() : 'p';
  const target = castle ? 'roque' : san.match(/x?[a-h][1-8](?=[^a-h1-8]*$)/)[0].replace('x', '×');
  const promoted = san.includes('=') ? ` (${spoken(san).match(/devient (\S+)/)[1]})` : '';
  return `<span class="chip" aria-label="${spoken(san)}"><svg viewBox="0 0 40 40"><use href="#${color}${piece}"/></svg>${target}${promoted}</span>`;
}

/** Suite de coups en images, numérotée. */
export const moveChips = (moves) => `<span class="line-moves">${moves.map(moveChip).join('')}</span>`;

/** Lignes cliquables d'une liste de parties. */
export function gameRows(list) {
  return list
    .map(
      (game) => `
        <button class="row" data-id="${esc(game.id)}">
          ${resultTag(game.outcome)}
          <span>
            <strong class="clip">${esc(game.opp)} ${game.oppElo ? `<small>(${esc(game.oppElo)})</small>` : ''}</strong>
            <small class="clip">${esc(game.opening || 'Ouverture inconnue')}</small>
          </span>
          <span class="end">${game.end ? formatDate(game.end) : ''}<br>${esc(game.tc)}</span>
        </button>`,
    )
    .join('');
}

/** Bilan chiffré d'une liste de parties. */
export function recordOf(list) {
  const count = (outcome) => list.filter((game) => game.outcome === outcome).length;
  const [win, draw, loss] = [count('win'), count('draw'), count('loss')];
  return { win, draw, loss, score: list.length ? Math.round((100 * (win + draw / 2)) / list.length) : 0 };
}

export const recordText = ({ win, draw, loss }) =>
  `${win} gagnée${plural(win)}, ${draw} nulle${plural(draw)}, ${loss} perdue${plural(loss)}`;

export const recordBar = ({ win, draw, loss }) =>
  `<span class="wdl">${[win, draw, loss].map((n) => `<i style="flex:${n}"></i>`).join('')}</span>`;

/** Ouvre la partie de la ligne touchée. */
export function openRow(event) {
  const row = event.target.closest('.row');
  if (row?.dataset.id) location.hash = `g-${row.dataset.id}`;
}

/** Sélection d'un seul bouton dans un groupe. */
export function pressOnly(container, button) {
  for (const other of container.children) other.setAttribute('aria-pressed', other === button);
}
