// Fenêtre « Ajouter » : charger un mois plus ancien, ou coller le PGN d'une partie.
import { firstMonth, player } from '../data/player.js';
import { loadMonth } from '../data/chesscom.js';
import { addGame, addPastedGames } from '../data/collection.js';
import { $, plural } from '../dom.js';
import { emit, games } from '../state.js';
import { locale, t } from '../i18n.js';

const added = (count) => t`${count} partie${plural(count)} ajoutée${plural(count)}.`;

export function openImportDialog(message = '') {
  const now = new Date();
  const first = firstMonth();
  const options = [];
  for (let d = new Date(now.getFullYear(), now.getMonth(), 1); d >= first; d.setMonth(d.getMonth() - 1)) {
    const value = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    const text = d.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
    options.push(`<option value="${value}">${text}</option>`);
  }
  $('month').innerHTML = options.join('');
  $('msg').textContent = message;
  $('dlg').hidden = false;
  $('month').focus();
}

function close() {
  $('dlg').hidden = true;
  $('add').focus();
}

async function loadSelectedMonth() {
  $('load').disabled = true;
  $('msg').textContent = t`Chargement…`;
  try {
    const before = games.size;
    (await loadMonth(player(), $('month').value)).forEach(addGame);
    $('msg').textContent = added(games.size - before);
    emit('games');
  } catch (error) {
    $('msg').textContent = error.message;
  }
  $('load').disabled = false;
}

async function savePaste() {
  const count = await addPastedGames($('paste').value);
  $('msg').textContent = count < 0 ? t`Aucune partie reconnue. Copie bien tout le PGN.` : added(count);
  if (count >= 0) $('paste').value = '';
}

export function initImportDialog() {
  $('add').onclick = () => openImportDialog();
  $('close').onclick = close;
  $('load').onclick = loadSelectedMonth;
  $('save').onclick = savePaste;
  $('dlg').onclick = (event) => event.target === $('dlg') && close();
  $('dlg').onkeydown = (event) => event.key === 'Escape' && close();
}
