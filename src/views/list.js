// « Parties » : filtres et liste des parties.
import { addPastedGames } from '../data/collection.js';
import { checkedRecently, isSyncing, lastPublished, refresh, setSyncMessage } from '../data/sync.js';
import { $, gameRows, openRow, plural, recordOf, recordText } from '../dom.js';
import { isInPeriod, periodSelect } from '../period.js';
import { byDate, games, on, state } from '../state.js';
import { openImportDialog } from './importDialog.js';

const PAGE = 60;
const OUTCOMES = { all: 'Toutes', loss: 'Défaites', win: 'Victoires', draw: 'Nulles' };

const filters = { outcome: 'all', period: '' };
let shown = PAGE;

export function drawList() {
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

/** État de la recherche de parties, visible aussi sur l'accueil. */
export function drawInfo() {
  $('info').textContent = state.syncMessage || (games.size ? '' : "Aucune partie pour l'instant.");
  $('check').disabled = isSyncing();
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
  $('clip').onclick = pasteGame;
  $('check').onclick = () => {
    if (checkedRecently()) {
      setSyncMessage("Déjà vérifié il y a moins d'une minute. Nouvel essai automatique");
    }
    refresh();
  };
  $('missing').onclick = () => {
    const last = lastPublished();
    openImportDialog(
      `${last ? `Dernière partie donnée par chess.com : ${last}. ` : ''}chess.com peut mettre jusqu'à 12 heures à publier une partie. Pour l'avoir tout de suite : dans chess.com, ouvre-la, touche Partager, copie le PGN, puis colle-le ici.`,
    );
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
  on('sync', drawInfo);
}
