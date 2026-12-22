// Écran d'accueil : dernière partie, filtres et liste des parties.
import { plies, review } from '../chess/analysis.js';
import { addPastedGames } from '../data/collection.js';
import { checkedRecently, isSyncing, refresh, setSyncMessage } from '../data/sync.js';
import { $, esc, formatDate, formatTime, gameRows, openRow, OUTCOME, plural, pressOnly } from '../dom.js';
import { analyses, byDate, games, newestGame, on, state } from '../state.js';
import { openImportDialog } from './importDialog.js';

const PAGE = 60;
let filter = 'all';
let shown = PAGE;

export function drawList() {
  drawLatest();
  const list = [...games.values()].filter((game) => filter === 'all' || game.outcome === filter).sort(byDate);
  $('rows').innerHTML = gameRows(list.slice(0, shown));
  $('more').hidden = list.length <= shown;
  drawInfo(list.length);
}

function drawInfo(count) {
  const total = games.size ? `${count} partie${plural(count)}` : '';
  $('info').textContent =
    [total, state.syncMessage].filter(Boolean).join('. ') || "Aucune partie pour l'instant.";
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
  $('latest').hidden = !game;
  if (!game) return;
  const isToday = new Date(game.end).toDateString() === new Date().toDateString();
  const day = isToday ? "aujourd'hui" : `le ${formatDate(game.end, 'long')}`;
  $('lastGame').dataset.id = game.id;
  $('lastGame').innerHTML = `
    <small>Ta dernière partie, ${day} à ${formatTime(game.end)}</small>
    <strong><span class="res ${game.outcome}">${OUTCOME[game.outcome]}</span> ${esc(game.opp)}</strong>
    <span>${esc(latestComment(game))}</span>`;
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
  } else if (!added) {
    setSyncMessage('Cette partie est déjà dans la liste');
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
  $('tabs').onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    pressOnly($('tabs'), button);
    filter = button.dataset.f;
    shown = PAGE;
    drawList();
  };

  const ifVisible = (action) => () => state.view === 'list' && action();
  on('games', ifVisible(drawList));
  on('sync', ifVisible(drawList));
  on('analysis', ifVisible(drawLatest));
  on('progress', () => {
    const isLatest = state.progress.id === newestGame()?.id;
    if (state.view === 'list' && isLatest && state.progress.done % 4 === 0) drawLatest();
  });
}
