// Petits outils d'affichage communs à tous les écrans.

import { paceName } from './chess/pace.js';
import { pieceName, spoken } from './chess/words.js';
import { locale, t } from './i18n.js';

export const $ = (id) => document.getElementById(id);

/** À utiliser pour TOUT texte venu de l'extérieur (pseudos, ouvertures…) avant de l'insérer en HTML. */
export const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Icône du jeu dessiné dans index.html. */
export const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;

/** Icône de chaque action, pour les boutons du bas de l'écran. */
const ACT_ICON = {
  next: 'next',
  again: 'refresh',
  redo: 'refresh',
  skipped: 'next',
  skip: 'next',
  problems: 'puzzle',
  leave: 'check',
  hint: 'bulb',
  solution: 'eye',
  retry: 'undo',
  why: 'help',
  whyNot: 'help',
  whyClose: 'close',
  now: 'last',
  free: 'pawn',
  follow: 'play',
  go: 'pawn',
  game: 'list',
  rival: 'shield',
  play: 'robot',
  safe: 'check',
  blunder: 'bolt',
  threat: 'eye',
  start: 'play',
  quit: 'close',
  done: 'check',
  story: 'play',
  punish: 'bolt',
  best: 'bulb',
  explore: 'pawn',
  path: 'path',
  stageAgain: 'refresh',
  stageNext: 'next',
  menu: 'gamepad',
  begin: 'play',
  watch: 'eye',
  ready: 'check',
  white: 'pawn',
  even: 'help',
  black: 'pawn',
  show: 'eye',
  giveUp: 'eye',
  clear: 'refresh',
  train: 'robot',
};

/** Bouton du bas de l'écran : une icône, et un mot dessous. */
export const dockButton = (act, text, className = '') =>
  `<button data-act="${act}" class="${className}">${icon(ACT_ICON[act] || 'next')}<span>${text}</span></button>`;

export const plural = (count) => (count > 1 ? 's' : '');

export const OUTCOME = { win: t`Gagné`, loss: t`Perdu`, draw: t`Nulle` };

export const formatDate = (time, month = 'short') =>
  new Date(time).toLocaleDateString(locale, { day: 'numeric', month });

export const formatTime = (time) =>
  new Date(time).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

export const resultTag = (outcome) => `<span class="res ${outcome}">${OUTCOME[outcome]}</span>`;

/** Coup en image : la pièce et sa case d'arrivée. */
export function moveChip({ san, color }) {
  const castle = san.startsWith('O');
  const piece = castle ? 'k' : /^[KQRBN]/.test(san) ? san[0].toLowerCase() : 'p';
  const target = castle ? t`roque` : san.match(/x?[a-h][1-8](?=[^a-h1-8]*$)/)[0].replace('x', '×');
  const promoted = san.includes('=') ? ` (${pieceName(san.match(/=(.)/)[1])})` : '';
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
            <small class="clip" dir="auto">${esc(game.opening || t`Ouverture inconnue`)}</small>
          </span>
          <span class="end">${game.end ? formatDate(game.end) : ''}<br>${esc(paceName(game))}</span>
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
  t`${win} gagnée${plural(win)}, ${draw} nulle${plural(draw)}, ${loss} perdue${plural(loss)}`;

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
