// Écran « Mes erreurs » : bilan, exemples et ouvertures conseillées.
import { Chess } from '../../vendor/chess.js';
import { drawBoard } from '../board.js';
import { french, moveLabel, plies, START_FEN } from '../chess/analysis.js';
import { ADVICE, GROUP_NAME } from '../chess/mistakes.js';
import { OPENINGS } from '../chess/openings.js';
import { computeStats } from '../chess/stats.js';
import { STATS } from '../config.js';
import { storage } from '../data/storage.js';
import { $, esc, formatDate, plural } from '../dom.js';
import { analyses, games, on, state } from '../state.js';
import { startTraining } from './play.js';

let request = 0; // un calcul plus récent annule l'affichage du précédent
let shownAdvice = null; // évite de remettre les échiquiers au début à chaque mise à jour

/** Met à jour le bandeau de l'accueil et, s'il est ouvert, l'écran du bilan. */
export async function drawErrors() {
  const my = ++request;
  const previous = await storage.get('conseil');
  const stats = await computeStats(games, analyses, previous);
  if (my !== request) return;
  if (stats.advice && stats.advice !== previous) storage.set('conseil', stats.advice);

  drawBanner(stats.advice);
  if (state.view !== 'errors') return;
  const waiting = stats.pending.length;
  $('todo').hidden = !waiting;
  $('todo').textContent =
    `${waiting} partie${plural(waiting)} de blitz à analyser. ` +
    "Garde l'appli ouverte, le bilan se complète tout seul.";
  if (stats.advice) {
    drawReport(stats);
    if (shownAdvice !== stats.advice) drawOpenings(stats.advice);
  } else {
    $('bilan').innerHTML = `
      <h2>Bilan en préparation</h2>
      <p>Il faut au moins ${STATS.minimum} parties de blitz analysées. Il y en a ${stats.analysed} pour l'instant.</p>`;
    $('learn').innerHTML = '';
  }
  shownAdvice = stats.advice;
}

function drawBanner(advice) {
  $('tip').hidden = !games.size;
  $('tip').innerHTML = advice
    ? `<strong>Ton erreur n° 1 : ${esc(GROUP_NAME[advice].toLowerCase())}</strong>
       <span>Vois l'ouverture et la défense à apprendre</span>`
    : `<strong>Mes erreurs les plus fréquentes</strong><span>Et les ouvertures à apprendre</span>`;
}

function drawReport({ advice, counts, errors, analysed }) {
  // « position » est un fourre-tout : toujours en dernier.
  const rows = Object.entries(counts).sort(
    ([a, countA], [b, countB]) => (a === 'position') - (b === 'position') || countB - countA,
  );
  const max = Math.max(...Object.values(counts));
  const bars = rows.map(
    ([group, count]) => `
      <div>
        <span>${esc(GROUP_NAME[group])}</span><b>${count}</b>
        <i class="${group === advice ? 'top' : ''}" style="width:${(100 * count) / max}%"></i>
      </div>`,
  );
  const examples = errors
    .filter((error) => error.group === advice)
    .slice(0, 5)
    .map(
      ({ game, ply }) => `
        <button class="er" data-id="${esc(game.id)}" data-ply="${ply}">
          <strong>${esc(moveLabel(plies(game)[ply - 1]))}</strong>
          contre ${esc(game.opp)}, le ${formatDate(game.end, 'long')}
        </button>`,
    );
  $('bilan').innerHTML = `
    <h2>${esc(GROUP_NAME[advice])}</h2>
    <p>C'est ton erreur la plus fréquente : ${counts[advice]} fois sur ${errors.length} grosses erreurs,
      dans tes ${analysed} dernières parties de blitz analysées.</p>
    <div class="bars">${bars.join('')}</div>
    <h2>Exemples récents</h2>
    ${examples.join('')}`;
}

function drawOpenings(advice) {
  const { white, black, why } = ADVICE[advice];
  const lessons = [
    ['Avec les blancs', OPENINGS[white]],
    ['Avec les noirs, contre e4', OPENINGS[black]],
    ['Avec les noirs, contre d4', OPENINGS.slave],
  ];
  const cards = lessons.map(
    ([when, { name }]) => `
      <article>
        <small>${when}</small>
        <h3>${esc(name)}</h3>
        <div class="bd" role="img" aria-label="Échiquier : ${esc(name)}"></div>
        <p class="mv"></p>
        <div class="two">
          <button data-step="-1">Coup précédent</button>
          <button data-step="1" class="main">Coup suivant</button>
          <button data-go class="wide">Jouer cette ouverture contre l'ordinateur</button>
        </div>
      </article>`,
  );
  $('learn').innerHTML = `
    <h2>À apprendre</h2>
    <p>${esc(why)} C'est un conseil d'entraînement, pas une garantie de résultat.</p>
    <div class="les">${cards.join('')}</div>`;
  $('learn')
    .querySelectorAll('article')
    .forEach((card, i) => setUpLesson(card, lessons[i][1]));
}

/** Fait défiler les coups d'une ouverture dans sa carte. */
function setUpLesson(card, { name, side, moves }) {
  const chess = new Chess();
  const line = moves.split(' ').map((san) => chess.move(san));
  const [previous, next] = card.querySelectorAll('[data-step]');
  let index = 0;

  const show = () => {
    const last = line[index - 1];
    drawBoard({
      element: card.querySelector('.bd'),
      fen: last ? last.after : START_FEN,
      last,
      arrow: line[index],
      flip: side === 'b',
    });
    card.querySelector('.mv').innerHTML = line
      .map((move, i) => {
        const number = i % 2 ? '' : `${i / 2 + 1}. `;
        const san = esc(french(move.san));
        return number + (i === index - 1 ? `<strong>${san}</strong>` : san);
      })
      .join(' ');
    previous.disabled = index === 0;
    next.disabled = index === line.length;
  };

  card.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if ('go' in button.dataset) return startTraining({ side, name, book: moves.split(' ') });
    index = Math.max(0, Math.min(line.length, index + Number(button.dataset.step)));
    show();
  };
  show();
}

/** @param {(id: string, ply: number) => void} openAt ouvre une partie à un demi-coup donné */
export function initErrorsView(openAt) {
  $('tip').onclick = () => (location.hash = 'erreurs');
  $('bilan').onclick = (event) => {
    const button = event.target.closest('.er');
    if (button) openAt(button.dataset.id, +button.dataset.ply);
  };
  const refreshIfVisible = () => (state.view === 'list' || state.view === 'errors') && drawErrors();
  on('games', refreshIfVisible);
  on('analysis', refreshIfVisible);
}
