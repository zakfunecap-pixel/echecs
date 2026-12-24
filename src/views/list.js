// « Parties » : filtres et liste des parties.
import { addPastedGames } from '../data/collection.js';
import { checkedRecently, isSyncing, lastPublished, refresh, setSyncMessage } from '../data/sync.js';
import { $, gameRows, openRow, plural, recordOf, recordText } from '../dom.js';
import { isInPeriod, periodSelect } from '../period.js';
import { byDate, games, on, state } from '../state.js';
import { openImportDialog } from './importDialog.js';
import { subnav } from './subnav.js';
import { t } from '../i18n.js';

const PAGE = 60;
const OUTCOMES = { all: t`Toutes`, loss: t`Défaites`, win: t`Victoires`, draw: t`Nulles` };

const filters = { outcome: 'all', period: '' };
let shown = PAGE;

export function drawList() {
  $('listNav').innerHTML = subnav('parties', 'parties');
  const all = [...games.values()].filter((game) => isInPeriod(game, filters.period));
  const list = all
    .filter((game) => filters.outcome === 'all' || game.outcome === filters.outcome)
    .sort(byDate);
  $('filters').innerHTML = `
    <div class="filters">
      ${periodSelect([...games.values()], filters.period)}
      <div class="seg" role="group" aria-label="${t`Résultat`}">
        ${Object.entries(OUTCOMES)
          .map(
            ([key, name]) =>
              `<button data-outcome="${key}" aria-pressed="${key === filters.outcome}">${name}</button>`,
          )
          .join('')}
      </div>
      ${all.length ? `<small>${t`${all.length} partie${plural(all.length)} : ${recordText(recordOf(all))}.`}</small>` : ''}
    </div>`;
  $('rows').innerHTML = gameRows(list.slice(0, shown)) || `<p class="empty">${t`Aucune partie ici.`}</p>`;
  $('more').hidden = list.length <= shown;
  drawInfo();
}

/** État de la recherche de parties, visible aussi sur l'accueil. */
export function drawInfo() {
  $('info').textContent = state.syncMessage || (games.size ? '' : t`Aucune partie pour l'instant.`);
  $('check').disabled = isSyncing();
}

const HOW_TO_COPY = t`Dans chess.com : ouvre la partie, touche la loupe (analyse), puis Options, Partager et Copier. Reviens ici et touche à nouveau « Coller ».`;

/** Colle une partie copiée dans chess.com, sans attendre qu'elle soit publiée, puis l'ouvre. */
async function pasteGame() {
  let text = '';
  try {
    text = await navigator.clipboard.readText();
  } catch {
    // Lecture refusée : on ouvre la fenêtre de collage.
  }
  const known = new Set(games.keys());
  const added = text ? await addPastedGames(text) : -1;
  if (added < 0) {
    const last = lastPublished();
    openImportDialog(
      t`${HOW_TO_COPY} Sinon, elle arrivera toute seule : chess.com peut mettre jusqu'à 12 heures à la publier.${last ? t` Dernière partie reçue : ${last}.` : ''}`,
    );
  } else if (added) {
    const [game] = [...games.values()].filter(({ id }) => !known.has(id)).sort(byDate);
    location.hash = `g-${game.id}`;
  } else setSyncMessage(t`Cette partie est déjà dans la liste.`);
}

export function initListView() {
  $('rows').onclick = openRow;
  $('check').onclick = () => {
    if (checkedRecently()) {
      setSyncMessage(t`Déjà vérifié il y a moins d'une minute. Nouvel essai automatique`);
    }
    refresh();
  };
  $('missing').onclick = pasteGame;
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
