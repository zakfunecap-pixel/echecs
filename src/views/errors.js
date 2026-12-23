// « Erreurs » : bilan par type, puis la liste détaillée de chaque type.
import { paceText } from '../chess/pace.js';
import { drawBoard } from '../board.js';
import { plies } from '../chess/analysis.js';
import { GROUP_HELP, GROUP_NAME, TYPE_NAME } from '../chess/mistakes.js';
import { LESSONS } from '../chess/themes.js';
import { STATS } from '../config.js';
import { isDone, reviewOf } from '../data/progress.js';
import { $, esc, formatDate, icon, plural } from '../dom.js';
import { insights } from '../insights.js';
import { moveLabel } from '../chess/words.js';
import { t } from '../i18n.js';

const PAGE = 15;
export const TREND_GAMES = 50;

/** Identifiant de révision d'une faute, partagé avec les exercices. */
export const errorId = ({ game, ply }) => `exo/${game.id}-${ply}`;

/** « position » est un fourre-tout : toujours en dernier. */
export const rankedGroups = (counts) =>
  Object.keys(counts).sort((a, b) => (a === 'position') - (b === 'position') || counts[b] - counts[a]);

/**
 * Compare les 50 dernières parties aux 50 d'avant.
 * @returns {{now: number, before: number, change: -1|0|1}|null} change : 0 si l'écart est trop petit pour compter
 */
export function trendOf(group, { recent, errors }) {
  if (recent.length < 2 * TREND_GAMES) return null;
  const count = (list) => {
    const ids = new Set(list.map((game) => game.id));
    return errors.filter((error) => error.group === group && ids.has(error.game.id)).length;
  };
  const now = count(recent.slice(0, TREND_GAMES));
  const before = count(recent.slice(TREND_GAMES, 2 * TREND_GAMES));
  const isSame = Math.abs(now - before) < Math.max(4, 0.3 * before);
  return { now, before, change: isSame ? 0 : Math.sign(now - before) };
}

function trendText(trend) {
  if (!trend) return '';
  const { now, before, change } = trend;
  if (!change) return t`stable`;
  return change < 0 ? t`en baisse : ${now} contre ${before}` : t`en hausse : ${now} contre ${before}`;
}

const pendingNote = (count) =>
  count
    ? `<p class="note">${t`${count} partie${plural(count)} ${paceText()} à analyser. Garde l'appli ouverte, le bilan se complète tout seul.`}</p>`
    : '';

export async function drawErrors() {
  const stats = await insights();
  const { advice, counts, errors, analysed, pending } = stats;
  if (!advice) {
    return `
      ${pendingNote(pending.length)}
      <h2>${t`Bilan en préparation`}</h2>
      <p>${t`Il faut au moins ${STATS.minimum} parties ${paceText()} analysées. Il y en a ${analysed} pour l'instant.`}</p>`;
  }
  const max = Math.max(...Object.values(counts));
  const rows = rankedGroups(counts).map((group) => {
    const trend = trendText(trendOf(group, stats));
    return `
      <button class="row plain" data-go="erreurs-${group}">
        <span>
          <strong>${esc(GROUP_NAME[group])}</strong>
          ${trend ? `<small>${trend}</small>` : ''}
          <span class="meter" style="display:block"><i style="width:${(100 * counts[group]) / max}%"></i></span>
        </span>
        <span class="end"><span class="count">${counts[group]}</span></span>
      </button>`;
  });
  return `
    <div class="card cta">
      <span class="tag">${t`Ton erreur n° 1`}</span>
      <h2>${esc(GROUP_NAME[advice])}</h2>
      <p>${esc(GROUP_HELP[advice])}</p>
      <button class="main big" data-go="seance-erreurs-${advice}">${t`M'entraîner sur mes propres fautes`}</button>
    </div>
    ${pendingNote(pending.length)}
    <h2>${t`Toutes tes grosses erreurs`}</h2>
    <p class="hint">${t`${errors.length} erreurs dans tes ${analysed} dernières parties ${paceText()} analysées. Touche une ligne pour voir le détail. La tendance compare tes ${TREND_GAMES} dernières parties aux ${TREND_GAMES} précédentes.`}</p>
    <div class="group" style="margin-top:12px">${rows.join('')}</div>`;
}

let shown = PAGE;
let shownGroup = '';

/** @param {string} group clé de GROUP_NAME */
export async function drawErrorGroup(group) {
  if (group !== shownGroup) shown = PAGE;
  shownGroup = group;
  const { errors } = await insights();
  const list = errors.filter((error) => error.group === group);
  const known = list.filter((error) => isDone(errorId(error))).length;
  const types = Object.keys(TYPE_NAME)
    .map((type) => [TYPE_NAME[type], list.filter((error) => error.type === type).length])
    .filter(([, count]) => count);
  const lessons = Object.entries(LESSONS).filter(([, lesson]) => lesson.group === group);
  const rows = list.slice(0, shown).map((error, i) => {
    const { game, ply, type } = error;
    const detail = TYPE_NAME[type] ? t`Pièce ${TYPE_NAME[type]}. ` : '';
    const done = reviewOf(errorId(error)).tries ? `<span class="good">${t`Déjà travaillée.`} </span>` : '';
    return `
      <button class="row" data-game="${esc(game.id)}" data-ply="${ply}">
        <span class="bd mini" data-board="${i}"></span>
        <span>
          <strong>${esc(moveLabel(plies(game)[ply - 1]))}</strong>
          <small>${done}${detail}</small>
          <small>${t`Contre ${esc(game.opp)}, le ${formatDate(game.end, 'long')}`}</small>
        </span>
        ${icon('next')}
      </button>`;
  });
  const draw = () => {
    for (const element of $('page').querySelectorAll('[data-board]')) {
      const { game, ply } = list[element.dataset.board];
      const move = plies(game)[ply - 1];
      drawBoard({ element, fen: move.before, arrows: [{ ...move, role: 'bad' }], flip: game.side === 'b' });
    }
  };
  const html = `
    <button class="main big" data-go="seance-erreurs-${group}">${t`M'entraîner sur ces positions`}</button>
    ${known ? `<p class="hint" style="margin-top:8px">${t`${known} position${plural(known)} déjà réussie${plural(known)}, plus proposée${plural(known)}.`}</p>` : ''}
    <p style="margin-top:16px">${esc(GROUP_HELP[group])}</p>
    ${types.length ? `<ul>${types.map(([name, count]) => `<li>${t`${count} fois : pièce ${name}`}</li>`).join('')}</ul>` : ''}
    ${lessons.length ? `<h2>${t`Leçons pour la corriger`}</h2>` : ''}
    ${lessons.length ? `<div class="group">${lessons.map(([id, { name, goal }]) => `<button class="row plain" data-go="lecon-${id}"><span><strong>${esc(name)}</strong><small>${esc(goal)}</small></span>${icon('next')}</button>`).join('')}</div>` : ''}
    <h2>${t`${list.length} erreur${plural(list.length)}, les plus récentes d'abord`}</h2>
    <div class="group">${rows.join('')}</div>
    ${list.length > shown ? `<button class="wide" style="margin-top:12px" data-more>${t`Voir plus`}</button>` : ''}`;
  return { html, draw, title: GROUP_NAME[group], more: () => (shown += PAGE) };
}
