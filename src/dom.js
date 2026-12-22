// Petits outils d'affichage communs à tous les écrans.

export const $ = (id) => document.getElementById(id);

/** À utiliser pour TOUT texte venu de l'extérieur (pseudos, ouvertures…) avant de l'insérer en HTML. */
export const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const plural = (count) => (count > 1 ? 's' : '');

export const OUTCOME = { win: 'Gagné', loss: 'Perdu', draw: 'Nulle' };

export const formatDate = (time, month = 'short') =>
  new Date(time).toLocaleDateString('fr-FR', { day: 'numeric', month });

export const formatTime = (time) =>
  new Date(time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Lignes cliquables d'une liste de parties. */
export function gameRows(list) {
  return list
    .map(
      (game) => `
        <button class="row" data-id="${esc(game.id)}">
          <span class="res ${game.outcome}">${OUTCOME[game.outcome]}</span>
          <span>
            <strong>${esc(game.opp)} ${game.oppElo ? `(${esc(game.oppElo)})` : ''}</strong>
            <small>${esc(game.opening || 'Ouverture inconnue')}</small>
          </span>
          <span class="r">${game.end ? formatDate(game.end) : ''}<br>${esc(game.tc)}</span>
        </button>`,
    )
    .join('');
}

/** Ouvre la partie de la ligne touchée. */
export function openRow(event) {
  const row = event.target.closest('.row');
  if (row) location.hash = `g-${row.dataset.id}`;
}

/** Sélection d'un seul bouton dans un groupe. */
export function pressOnly(container, button) {
  for (const other of container.children) other.setAttribute('aria-pressed', other === button);
}
