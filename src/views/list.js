// Accueil : dernière partie, filtres et liste des parties.
import { plies, review } from '../chess/analysis.js';
import { addPastedGames } from '../data/collection.js';
import { checkedRecently, isSyncing, refresh, setSyncMessage } from '../data/sync.js';
import {
  $,
  esc,
  formatDate,
  formatTime,
  gameRows,
  openRow,
  plural,
  recordOf,
  recordText,
  resultTag,
} from '../dom.js';
import { isInPeriod, periodSelect } from '../period.js';
import { analyses, byDate, games, newestGame, on, state } from '../state.js';
import { openImportDialog } from './importDialog.js';

const PAGE = 60;
const OUTCOMES = { all: 'Toutes', loss: 'Défaites', win: 'Victoires', draw: 'Nulles' };

const filters = { outcome: 'all', period: '' };
let shown = PAGE;

export function drawList() {
  drawLatest();
  const all = [...games.values()].filter((game) => isInPeriod(game, filters.period));
  const list = all
    .filter((game) => filters.outcome === 'all' || game.outcome === filters.outcome)
    .sort(byDate);
  $('filters').innerHTML = `
    <div class="filters">
      ${periodSelect([...games.values()], filters.period)}
      <div class="seg" role="group" aria-label="Résultat">
        ${Object.entries(OUTCOMES)
          .map(
            ([key, name]) =>
              `<button data-outcome="${key}" aria-pressed="${key === filters.outcome}">${name}</button>`,
          )
          .join('')}
      </div>
      ${all.length ? `<small>${all.length} partie${plural(all.length)} : ${recordText(recordOf(all))}.</small>` : ''}
    </div>`;
  $('rows').innerHTML = gameRows(list.slice(0, shown)) || '<p class="empty">Aucune partie ici.</p>';
  $('more').hidden = list.length <= shown;
  drawInfo();
}

function drawInfo() {
  $('info').textContent = state.syncMessage || (games.size ? '' : "Aucune partie pour l'instant.");
  $('check').disabled = isSyncing();
}

function latestComment(game) {
  const analysis = analyses.get(game.id);
  if (analysis) return review(game, plies(game), analysis.evs).why.slice(0, 2).join(' ');
  if (state.progress?.id === game.id) {
    return `Analyse en cours : ${Math.round((100 * state.progress.done) / state.progress.total)} %`;
  }
  return "Touche pour lancer l'analyse.";
}

function drawLatest() {
  const game = newestGame();
  $('lastGame').hidden = !game;
  if (!game) return;
  const isToday = new Date(game.end).toDateString() === new Date().toDateString();
  const day = isToday ? "aujourd'hui" : `le ${formatDate(game.end, 'long')}`;
  $('lastGame').dataset.id = game.id;
  $('lastGame').innerHTML = `
    <small>Dernière partie, ${day} à ${formatTime(game.end)}</small>
    <h3>${resultTag(game.outcome)} ${esc(game.opp)}</h3>
    <p>${esc(latestComment(game))}</p>`;
}

/** Colle une partie copiée dans chess.com, sans attendre qu'elle soit publiée. */
async function pasteGame() {
  let text = '';
  try {
    text = await navigator.clipboard.readText();
  } catch {
    // Lecture refusée : on ouvre la fenêtre de collage.
  }
  const added = text ? await addPastedGames(text) : -1;
  if (added < 0) {
    openImportDialog('Dans chess.com, ouvre la partie, touche Partager puis copie le PGN. Colle-le ici.');
  } else {
    setSyncMessage(
      added
        ? `${added} partie${plural(added)} ajoutée${plural(added)}`
        : 'Cette partie est déjà dans la liste',
    );
  }
}

export function initListView() {
  $('rows').onclick = openRow;
  $('lastGame').onclick = () => (location.hash = `g-${$('lastGame').dataset.id}`);
  $('clip').onclick = pasteGame;
  $('check').onclick = () => {
    if (checkedRecently()) {
      setSyncMessage("Déjà vérifié il y a moins d'une minute. Nouvel essai automatique");
    }
    refresh();
  };
  $('more').onclick = () => {
    shown += PAGE;
    drawList();
  };
  const apply = (change) => {
    Object.assign(filters, change);
    shown = PAGE;
    drawList();
  };
  $('filters').onchange = (event) => apply({ period: event.target.value });
  $('filters').onclick = (event) => {
    const { outcome } = event.target.closest('button')?.dataset || {};
    if (outcome) apply({ outcome });
  };

  const ifVisible = (action) => () => state.view === 'list' && action();
  on('games', ifVisible(drawList));
  on('sync', ifVisible(drawInfo));
  on('analysis', ifVisible(drawLatest));
  on('progress', () => {
    const isLatest = state.progress.id === newestGame()?.id;
    if (state.view === 'list' && isLatest && state.progress.done % 4 === 0) drawLatest();
  });
}
