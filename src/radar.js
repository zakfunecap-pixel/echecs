// L'alerte « menace » : la même sur tous les échiquiers. Quand c'est à l'utilisateur de jouer et que
// l'adversaire prépare quelque chose, des flèches violettes le montrent, avec une phrase sous l'échiquier.
// Si l'échiquier porte déjà d'autres flèches, celles de la menace attendent un appui sur la phrase.
//
// Gardé dans localStorage : menaces  'non' pour ne plus les voir
import { dangerArrows, dangersFor, describeDanger } from './chess/dangers.js';
import { esc, icon } from './dom.js';
import { t } from './i18n.js';

const NONE = { dangers: [], at: -1, arrows: [] };

let isOn = null;
let opened = { fen: '', at: -1 }; // menace choisie d'un appui, tant que la position ne change pas
let redraw = () => {};

function isWatching() {
  if (isOn === null) {
    isOn = true;
    try {
      isOn = localStorage.getItem('menaces') !== 'non';
    } catch {
      // stockage refusé : l'alerte reste allumée
    }
  }
  return isOn;
}

/**
 * Menaces à montrer dans une position.
 * @param {string} fen
 * @param {'w'|'b'} side camp de l'utilisateur ; rien n'est montré quand c'est à l'adversaire de jouer
 * @param {object[]} [others] flèches déjà prévues sur l'échiquier
 * @returns {{dangers: object[], at: number, arrows: object[]}} at : la menace dessinée, ou -1 ; arrows : toutes les
 *   flèches à dessiner
 */
export function radarOf(fen, side, others = []) {
  if (!isWatching() || fen.split(' ')[1] !== side) return { ...NONE, arrows: others };
  const dangers = dangersFor(fen, side);
  if (!dangers.length) return { ...NONE, arrows: others };
  const at = opened.fen === fen ? opened.at : others.length ? -1 : 0;
  return { fen, dangers, at, arrows: at < 0 ? others : dangerArrows(dangers[at]) };
}

/**
 * La phrase à placer sous l'échiquier. Un appui montre ses flèches, puis la menace suivante, puis les cache.
 * @param {object} radar rendu par radarOf
 * @param {() => void} onChange redessine l'écran
 */
export function radarHtml({ fen, dangers, at }, onChange) {
  if (!dangers.length) return '';
  redraw = onChange;
  const { title, text, advice } = describeDanger(dangers[Math.max(at, 0)]);
  const state = at < 0 ? t`Montrer` : dangers.length > 1 ? `${at + 1} / ${dangers.length}` : '';
  return `
    <button class="danger" data-danger="${esc(fen)}" data-at="${at}" data-count="${dangers.length}">
      ${icon('eye')}
      <span><strong>${title}</strong> ${esc(text)}<small>${esc(advice)}</small></span>
      <em>${state}</em>
    </button>`;
}

/** Dans une partie contre l'ordinateur : prévient sans rien dire, pour laisser chercher. */
export const nudgeHtml = () => `
  <button class="danger">
    ${icon('eye')}
    <span><strong>${t`Regarde bien`}</strong> ${t`Il prépare quelque chose. Tu vois quoi ?`}</span>
    <em>${t`Montrer`}</em>
  </button>`;

/** Réglage, pour l'accueil. */
export const radarSwitch = () => `
  <h2>${t`Pour t'aider`}</h2>
  <button class="switch" role="switch" data-radar aria-checked="${isWatching()}">
    <span><strong>${t`Menaces cachées`}</strong><small>${t`Des flèches violettes quand l'adversaire prépare un coup dangereux.`}</small></span>
    <i aria-hidden="true"></i>
  </button>`;

export function initRadar() {
  document.addEventListener('click', ({ target }) => {
    const { danger, at, count } = target.closest('[data-danger]')?.dataset || {};
    if (danger) {
      const next = +at + 1;
      opened = { fen: danger, at: next < +count ? next : -1 };
      redraw();
      return;
    }
    const button = target.closest('[data-radar]');
    if (!button) return;
    isOn = !isWatching();
    button.setAttribute('aria-checked', isOn);
    try {
      localStorage.setItem('menaces', isOn ? 'oui' : 'non');
    } catch {
      // stockage refusé : le réglage tient jusqu'à la fermeture
    }
  });
}
