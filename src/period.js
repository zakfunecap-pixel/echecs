// Filtre par année ou par mois, commun à la liste des parties et aux adversaires.
import { esc } from './dom.js';
import { locale, t } from './i18n.js';

const keyOf = (time) => {
  const date = new Date(time);
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}`;
};

/** @param {string} period '' (tout), « 2026 » ou « 2026/12 » */
export const isInPeriod = (game, period) => !period || keyOf(game.end).startsWith(period);

const monthName = (key) => {
  const [year, month] = key.split('/');
  const name = new Date(+year, month - 1, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  return name[0].toUpperCase() + name.slice(1);
};

/** Menu des périodes où il y a des parties, avec leur nombre. */
export function periodSelect(list, period) {
  const counts = new Map();
  for (const game of list) {
    const key = keyOf(game.end);
    counts.set(key, (counts.get(key) || 0) + 1);
    counts.set(key.slice(0, 4), (counts.get(key.slice(0, 4)) || 0) + 1);
  }
  const option = (value, text) =>
    `<option value="${esc(value)}" ${value === period ? 'selected' : ''}>${esc(text)}</option>`;
  const keys = [...counts.keys()].sort().reverse();
  const years = keys.filter((key) => key.length === 4);
  const groups = years.map((year) => {
    const months = keys.filter((key) => key.startsWith(`${year}/`));
    return `
      <optgroup label="${year}">
        ${option(year, t`Toute l'année ${year} (${counts.get(year)})`)}
        ${months.map((key) => option(key, `${monthName(key)} (${counts.get(key)})`)).join('')}
      </optgroup>`;
  });
  return `
    <select data-filter="period" aria-label="${t`Période`}">
      ${option('', t`Toutes les dates (${list.length})`)}
      ${groups.join('')}
    </select>`;
}
