// « Mes trophées » : le niveau, puis les médailles gagnées et ce qui manque pour la suivante.
import { experience, trophies } from '../data/trophies.js';
import { esc, icon } from '../dom.js';
import { t } from '../i18n.js';

const MEDAL = ['', t`Bronze`, t`Argent`, t`Or`];

/** Le niveau dans un anneau, avec la pièce du grade. */
export function levelRing(size = 72) {
  const { share, grade } = experience();
  const length = 2 * Math.PI * 28;
  return `
    <svg class="ring level" style="width:${size}px;height:${size}px" viewBox="0 0 64 64" role="img" aria-label="${grade.name}">
      <circle cx="32" cy="32" r="28"/>
      <circle class="on" cx="32" cy="32" r="28" stroke-dasharray="${(length * share).toFixed(1)} ${length.toFixed(1)}"/>
      <svg x="13" y="12" width="38" height="38" viewBox="0 0 40 40"><use href="#w${grade.piece}"/></svg>
    </svg>`;
}

function trophyRow({ icon: symbol, name, text, value, goals, medal }) {
  const next = goals[medal];
  return `
    <div class="row trophy m${medal}">
      <span class="badge">${icon(symbol)}</span>
      <span>
        <strong>${esc(name)}</strong>
        <small>${esc(text)}</small>
        ${next ? `<span class="meter" style="display:block"><i style="width:${Math.round((100 * value) / next)}%"></i></span>` : ''}
      </span>
      <span class="end"><b>${MEDAL[medal]}</b><br>${next ? `${value} / ${next}` : value}</span>
    </div>`;
}

export async function drawTrophies() {
  const list = await trophies();
  const { level, left, grade, next } = experience();
  const medals = list.reduce((sum, { medal }) => sum + medal, 0);
  return `
    <div class="card levelcard">
      ${levelRing(84)}
      <div>
        <h2>${t`Niveau ${level}`} · ${grade.name}</h2>
        <p>${t`Encore ${left} points avant le niveau ${level + 1}.`}</p>
        ${next ? `<small>${t`Prochain grade : ${next.name}, au niveau ${next.from}.`}</small>` : ''}
      </div>
    </div>
    <h2>${t`${medals} médailles sur ${3 * list.length}`}</h2>
    <div class="group">${list
      .sort((a, b) => b.medal - a.medal)
      .map(trophyRow)
      .join('')}</div>`;
}
