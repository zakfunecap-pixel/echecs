// Petites courbes, une seule série à la fois. Toucher la courbe affiche la valeur du point le plus proche.
import { esc, formatDate } from './dom.js';
import { t } from './i18n.js';

const [WIDTH, HEIGHT] = [340, 130];
const PAD = { left: 6, right: 40, top: 14, bottom: 6 };

/** Échelle ronde qui contient toutes les valeurs. */
function scaleOf(values, minimumSpan) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const extra = Math.max(0, minimumSpan - (high - low)) / 2;
  return [Math.max(0, low - extra), high + extra];
}

/**
 * @param {{time: number, value: number}[]} points du plus ancien au plus récent
 * @param {{label: string, format?: (value: number) => string, span?: number, id: string}} options
 */
export function lineChart(points, { label, format = String, span = 60, id }) {
  const [low, high] = scaleOf(
    points.map((point) => point.value),
    span,
  );
  const [first, last] = [points[0].time, points.at(-1).time];
  const x = ({ time }, i) =>
    PAD.left + ((WIDTH - PAD.left - PAD.right) * (last > first ? (time - first) / (last - first) : i)) / 1;
  const y = ({ value }) =>
    PAD.top + (HEIGHT - PAD.top - PAD.bottom) * (1 - (value - low) / (high - low || 1));
  const spots = points.map((point, i) => [x(point, i).toFixed(1), y(point).toFixed(1)]);
  const [endX, endY] = spots.at(-1);
  const line = spots.map((spot) => spot.join(',')).join(' ');
  const base = HEIGHT - PAD.bottom;
  const data = points
    .map(({ time, value }, i) => [...spots[i], formatDate(time), format(value)].join('|'))
    .join(';');
  return `
    <figure class="chart" data-chart="${esc(data)}">
      <figcaption><span>${esc(label)}</span><output></output></figcaption>
      <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${esc(t`${label} : de ${format(points[0].value)} à ${format(points.at(-1).value)}`)}">
        <defs><linearGradient id="fill-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="from"/><stop offset="1" class="to"/></linearGradient></defs>
        <line class="grid" x1="0" x2="${WIDTH}" y1="${base}" y2="${base}"/>
        <polygon fill="url(#fill-${id})" points="${spots[0][0]},${base} ${line} ${endX},${base}"/>
        <polyline points="${line}"/>
        <line class="cursor" y1="${PAD.top}" y2="${base}" hidden/>
        <circle cx="${endX}" cy="${endY}" r="4.5"/>
        <text x="${+endX + 8}" y="${+endY + 4}">${esc(format(points.at(-1).value))}</text>
      </svg>
      <div class="ends"><span>${formatDate(first)}</span><span>${formatDate(last)}</span></div>
    </figure>`;
}

/** À appeler une fois : suit le doigt ou la souris sur toutes les courbes de la page. */
export function initCharts(root) {
  const show = (event) => {
    const chart = event.target.closest?.('[data-chart]');
    if (!chart) return;
    const svg = chart.querySelector('svg');
    const box = svg.getBoundingClientRect();
    const wanted = ((event.clientX - box.left) / box.width) * WIDTH;
    const spots = chart.dataset.chart.split(';').map((entry) => entry.split('|'));
    const [x, y, date, value] = spots.reduce((best, spot) =>
      Math.abs(spot[0] - wanted) < Math.abs(best[0] - wanted) ? spot : best,
    );
    chart.querySelector('output').textContent = t`${value}, le ${date}`;
    const cursor = chart.querySelector('.cursor');
    cursor.removeAttribute('hidden');
    cursor.setAttribute('x1', x);
    cursor.setAttribute('x2', x);
    const dot = chart.querySelector('circle');
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
  };
  root.addEventListener('pointermove', show);
  root.addEventListener('pointerdown', show);
}
