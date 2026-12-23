// « Progrès » : classement, erreurs et entraînement au fil du temps, puis « Mon temps ».
import { paceText } from '../chess/pace.js';
import { lineChart } from '../chart.js';
import { clockAdvice, clockReport } from '../chess/clock.js';
import { conversionSoon } from '../chess/conversion.js';
import { GROUP_NAME } from '../chess/mistakes.js';
import { errorTrend, ratings } from '../chess/trends.js';
import { currentStreak, lastWeek } from '../data/activity.js';
import { knownCount } from '../data/progress.js';
import { bestScore } from './rush.js';
import { esc, formatDate, icon, plural } from '../dom.js';
import { insights, recentGames } from '../insights.js';
import { games } from '../state.js';
import { percentOf } from './winning.js';

const signed = (value) => (value > 0 ? `+${value}` : `${value}`);
const decimal = (value) => value.toFixed(1).replace('.', ',');

export const link = (go, symbol, title, text) => `
  <button class="row" data-go="${go}">
    <span class="badge">${icon(symbol)}</span>
    <span><strong>${esc(title)}</strong><small>${esc(text)}</small></span>
    ${icon('next')}
  </button>`;

/** Sept pastilles, une par jour, avec la série en cours. */
export function weekDots() {
  const days = lastWeek().map(({ time, count }) => {
    const letter = new Date(time).toLocaleDateString('fr-FR', { weekday: 'narrow' });
    return `<span class="${count ? 'on' : ''}" title="${count} exercice${plural(count)}">${letter}</span>`;
  });
  return `<div class="week" role="img" aria-label="${currentStreak()} jours d'affilée">${days.join('')}</div>`;
}

function ratingBlock({ pace, points, current, best, change, since }) {
  const color = change > 0 ? 'good' : change < 0 ? 'bad' : '';
  return `
    <div class="card">
      <div class="figure">
        <span><small>${esc(pace)}</small><b>${current}</b></span>
        <span class="end">
          ${change == null ? '' : `<strong class="${color}">${signed(change)}</strong><small>depuis le ${formatDate(since)}</small>`}
        </span>
      </div>
      ${best === Math.min(...points.map(({ value }) => value)) ? '<p class="hint">Pas de changement sur la période.</p>' : lineChart(points, { label: 'Classement chess.com', id: pace.toLowerCase().replace(/\W/g, '') }) + `<small>Record sur la période : ${best}.</small>`}
    </div>`;
}

export async function drawProgress() {
  const stats = await insights();
  const unknown = new Set(stats.pending.map((game) => game.id));
  const analysed = stats.recent.filter((game) => !unknown.has(game.id));
  const trend = errorTrend(analysed, stats.errors);
  const conversion = conversionSoon(recentGames());
  const curves = ratings([...games.values()]).slice(0, 3);
  const best = await bestScore();
  const streak = currentStreak();
  const [before, now] = [trend[0], trend.at(-1)];

  const errorsCard =
    trend.length > 1
      ? `
        <div class="card">
          <div class="figure">
            <span><small>Grosses erreurs par partie</small><b>${decimal(now.value)}</b></span>
            <span class="end"><strong class="${now.value < before.value ? 'good' : now.value > before.value ? 'bad' : ''}">${signed(+(now.value - before.value).toFixed(1)).replace('.', ',')}</strong><small>depuis le ${formatDate(before.time)}</small></span>
          </div>
          ${lineChart(trend, { label: `Par tranches de 25 parties ${paceText()}`, format: decimal, span: 1, id: 'erreurs' })}
          <small>Plus la courbe descend, mieux c'est.</small>
        </div>`
      : '';
  const tile = (value, text) => `<div><b>${value}</b><span>${text}</span></div>`;
  return `
    <h2>Ton entraînement</h2>
    <div class="card">
      ${weekDots()}
      <p style="margin-top:12px">${
        streak
          ? `${streak} jour${plural(streak)} d'affilée. Quelques exercices par jour valent mieux qu'une longue séance.`
          : 'Fais un exercice aujourd’hui pour commencer une série.'
      }</p>
      <div class="nums">
        ${tile(knownCount('ouv/'), 'variantes sues')}
        ${tile(knownCount('lecon/'), 'leçons sues')}
        ${tile(best, 'record éclair')}
      </div>
    </div>
    <h2>Ton classement</h2>
    ${curves.map(ratingBlock).join('') || '<p class="empty">Il me faut des parties classées sur plusieurs jours.</p>'}
    <h2>Tes erreurs</h2>
    ${errorsCard}
    <div class="group" style="margin-top:10px">
      ${link('profil', 'person', 'Mon profil', 'Les fautes qui se répètent, et quand tu joues mal')}
      ${link('erreurs', 'target', 'Mes erreurs par type', stats.advice ? `N° 1 : ${GROUP_NAME[stats.advice].toLowerCase()}` : 'Bilan en préparation')}
      ${link('gagner', 'trophy', 'Gagner mes parties gagnées', conversion?.total ? `${percentOf(conversion)} % de tes avantages sont gagnés` : 'Les parties où tu étais devant')}
      ${link('temps', 'clock', 'Mon temps', 'Ce que ta pendule dit de tes erreurs')}
    </div>
    <h2>Ton jeu</h2>
    <div class="group">
      ${link('ouvertures', 'book', 'Mes ouvertures', 'Tes résultats, ouverture par ouverture')}
      ${link('adversaires', 'people', 'Mes adversaires', 'Leurs habitudes, et comment les battre')}
    </div>`;
}

const percent = (share) => `${Math.round(100 * share)} %`;

export async function drawClock() {
  const { recent, pending, errors } = await insights();
  const unknown = new Set(pending.map((game) => game.id));
  const report = clockReport(
    recent.filter((game) => !unknown.has(game.id)),
    errors,
  );
  if (!report.games) {
    return `<p class="empty">Il me faut des parties ${paceText()} analysées, avec leur pendule.</p>`;
  }
  const advice = clockAdvice(report);
  const max = Math.max(...report.buckets.map(({ rate }) => rate)) || 1;
  const tile = (value, text) => `<div><b>${value}</b><span>${text}</span></div>`;
  const { lead } = report;
  return `
    ${
      advice
        ? `<div class="card cta"><span class="tag">Le conseil</span><h2>${esc(advice.title)}</h2><p>${esc(advice.text)}</p>
            <button class="main big" data-go="seance-gaffe">M'entraîner : coup sûr ou gaffe</button></div>`
        : '<p class="note">Ta gestion du temps ne montre pas de gros défaut.</p>'
    }
    <h2>En chiffres</h2>
    <p class="hint">Sur tes ${report.games} dernières parties ${paceText()} analysées. « Trop vite » : une grosse erreur jouée en moins de 4 secondes, alors qu'il te restait plus d'un quart de ton temps.</p>
    <div class="nums">
      ${tile(percent(report.lost ? report.lostOnTime / report.lost : 0), 'de tes défaites au temps')}
      ${tile(percent(report.errors ? report.quick / report.errors : 0), 'd’erreurs jouées trop vite')}
      ${tile(report.leftWhenLost == null ? '–' : percent(report.leftWhenLost), 'du temps inutilisé quand tu perds')}
    </div>
    <h2>Erreurs selon le temps de réflexion</h2>
    <p class="hint">Grosses erreurs pour 100 coups, à partir du 9e coup. Tes coups longs sont souvent les plus difficiles : c'est normal d'y voir plus d'erreurs.</p>
    <div class="group" style="margin-top:12px">${report.buckets
      .filter(({ moves }) => moves >= 20)
      .map(
        ({ name, moves, rate }) => `
          <div class="row plain">
            <span><strong>${name}</strong><small>${moves} coups</small><span class="meter" style="display:block"><i style="width:${(100 * rate) / max}%"></i></span></span>
            <span class="end count">${decimal(rate)}</span>
          </div>`,
      )
      .join('')}</div>
    ${
      lead == null
        ? ''
        : `<h2>Au 20e coup</h2><p>${
            Math.abs(lead) < 0.03
              ? 'Tu as en moyenne autant de temps que ton adversaire.'
              : `Tu as en moyenne ${percent(Math.abs(lead))} du temps de départ ${lead > 0 ? "d'avance sur" : 'de retard sur'} ton adversaire.`
          }</p>`
    }`;
}
