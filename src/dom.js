// Petits outils d'affichage communs à tous les écrans.

import { spoken } from './chess/words.js';

export const $ = (id) => document.getElementById(id);

/** À utiliser pour TOUT texte venu de l'extérieur (pseudos, ouvertures…) avant de l'insérer en HTML. */
export const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Icône du jeu dessiné dans index.html. */
export const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;

/** Boutons ◀ ▶ pour parcourir des coups. */
export const stepButtons = ({ back, forward, noBack = false, noForward = false }) => `
  <button data-act="${back}" class="step" aria-label="Coup précédent"${noBack ? ' disabled' : ''}>${icon('back')}</button>
  <button data-act="${forward}" class="step main" aria-label="Coup suivant"${noForward ? ' disabled' : ''}>${icon('next')}</button>`;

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
