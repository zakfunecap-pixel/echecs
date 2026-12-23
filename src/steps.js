// Les boutons ⏮ ◀ ⏯ ▶ ⏭, les mêmes sous chaque échiquier : un coup à la fois, défilement au doigt
// ou lecture automatique.
import { PACE } from './config.js';
import { $, icon } from './dom.js';

const STEPS = [
  ['first', 'first', 'Aller au début'],
  ['prev', 'back', 'Coup précédent'],
  ['play', 'play', 'Lecture'],
  ['next', 'next', 'Coup suivant'],
  ['last', 'last', 'Aller à la fin'],
];

const stepButtons = () =>
  STEPS.map(
    ([step, image, label]) =>
      `<button data-n="${step}" class="step${step === 'next' ? ' main' : ''}" aria-label="${label}">${icon(image)}</button>`,
  ).join('');

// ---------- Lecture automatique ----------

const MAX_FOUND = 16; // coups cherchés par le moteur d'affilée ; un nouvel appui continue
const READING = 40; // ms par lettre, quand un texte accompagne chaque coup
const LONGEST = 4500;
const POLL = 80;

let playing = null; // barre dont les coups se déroulent, ou null
let token = 0; // change à chaque départ et à chaque arrêt

const states = new WeakMap(); // derniers réglages reçus par drawSteps, pour chaque barre
const buttonOf = (bar, step) => bar.querySelector(`[data-n=${step}]`);
const wait = (delay) => new Promise((resolve) => setTimeout(resolve, delay));

function drawPlay(bar, isPlaying) {
  const button = buttonOf(bar, 'play');
  if (!button || button.getAttribute('aria-pressed') === String(isPlaying)) return;
  button.innerHTML = icon(isPlaying ? 'pause' : 'play');
  button.setAttribute('aria-label', isPlaying ? 'Pause' : 'Lecture');
  button.setAttribute('aria-pressed', isPlaying);
}

/** Sur un petit écran, un bouton du bas lance la lecture : l'échiquier doit être visible en entier. */
function showBoard(bar) {
  const hidden =
    $('top').offsetHeight + 8 - bar.parentElement.querySelector('.bd').getBoundingClientRect().top;
  if (hidden > 8) scrollBy({ top: -hidden, behavior: 'smooth' });
}

export function stopAutoplay() {
  const bar = playing;
  playing = null;
  token++;
  if (bar) drawPlay(bar, false);
}

/** Déroule les coups comme si l'on touchait ▶ à intervalle régulier, jusqu'au bout ou jusqu'à un appui. */
export async function startAutoplay(bar) {
  stopAutoplay();
  const my = token;
  playing = bar;
  drawPlay(bar, true);
  showBoard(bar);
  const isStopped = () => my !== token || !bar.isConnected || !bar.offsetParent;
  const next = () => buttonOf(bar, 'next');

  if (next().disabled) {
    // Tout est déjà vu : on remonte, puis on rejoue.
    const { rewind } = states.get(bar);
    if (rewind) for (let i = 0; i < rewind; i++) buttonOf(bar, 'prev').click();
    else buttonOf(bar, 'first').click();
    await wait(PACE / 2);
  }
  let found = 0;
  while (!isStopped() && !next().disabled) {
    if (buttonOf(bar, 'last').disabled && ++found > MAX_FOUND) break;
    next().click();
    while (!isStopped() && states.get(bar).isBusy) await wait(POLL);
    if (isStopped() || states.get(bar).isPausePoint) break;
    await wait(Math.min(LONGEST, Math.max(PACE, READING * states.get(bar).text.length)));
  }
  if (my === token) stopAutoplay();
}

// ---------- Boutons ----------

/**
 * Les boutons restent en place d'un coup à l'autre : seul leur état change.
 * @param {HTMLElement} bar
 * @param {object} options
 * @param {boolean} [options.isBusy] un coup est en train d'être cherché ou joué
 * @param {boolean} [options.canPlay] la lecture a un sens ici ; par défaut, dès qu'il y a un coup à voir
 * @param {boolean} [options.hasPlay] false : pas de bouton de lecture
 * @param {boolean} [options.isPlaying] pour un écran qui a sa propre lecture automatique
 * @param {number} [options.rewind] coups à revoir quand on est au bout ; tous par défaut
 * @param {boolean} [options.isPausePoint] la lecture s'arrête d'elle-même ici
 * @param {string} [options.text] texte à lire avec le coup : la lecture en laisse le temps
 */
export function drawSteps(
  bar,
  {
    noBack = false,
    noForward = false,
    noLast = noForward,
    isBusy = false,
    canPlay = !isBusy && !(noBack && noForward),
    hasPlay = true,
    isPlaying = playing === bar,
    rewind = 0,
    isPausePoint = false,
    text = '',
  },
) {
  if (!bar.childElementCount) bar.innerHTML = stepButtons();
  states.set(bar, { isBusy, rewind, isPausePoint, text });
  const [first, previous, play, next, last] = bar.children;
  first.disabled = previous.disabled = noBack;
  play.hidden = !hasPlay;
  play.disabled = !canPlay && !isPlaying;
  next.disabled = noForward;
  last.disabled = noLast;
  drawPlay(bar, isPlaying);
}

/** Nouvelle place après un appui, entre 0 et `count`. */
export const stepTo = (step, index, count) =>
  Math.max(0, Math.min(count, { first: 0, prev: index - 1, next: index + 1, last: count }[step]));

/**
 * @param {(step: 'first'|'prev'|'next'|'last') => void} onStep
 * @param {() => boolean} [onPlay] pour un écran qui a sa propre lecture ; false : lecture habituelle
 */
export function initSteps(bar, onStep, onPlay = () => false) {
  bar.onclick = (event) => {
    const step = event.target.closest('button')?.dataset.n;
    if (step === 'play') {
      if (playing === bar) stopAutoplay();
      else if (!onPlay()) startAutoplay(bar);
    } else if (step) onStep(step);
  };
}

// ---------- Doigt et clavier ----------

const HOLD_DELAY = 400; // ms avant que les coups défilent
const HOLD_PACE = 170;

/**
 * Partout : garder le doigt sur ◀ ou ▶ fait défiler les coups, les flèches du clavier marchent, et
 * toucher un bouton ou l'échiquier arrête la lecture automatique.
 */
export function initStepGestures() {
  const stopIfTouched = ({ target, isTrusted }) => {
    if (!playing || !isTrusted || target.closest?.('[data-n=play]')) return;
    if (target.closest?.('button, a, .bd, svg')) stopAutoplay();
  };
  addEventListener('pointerdown', stopIfTouched, true);
  addEventListener('click', stopIfTouched, true);
  addEventListener('hashchange', stopAutoplay);
  document.addEventListener('visibilitychange', () => document.hidden && stopAutoplay());

  let timer = 0;
  let held = null;
  const release = () => clearTimeout(timer);
  addEventListener('pointerdown', (event) => {
    release();
    held = null;
    const button = event.target.closest?.('.movebar [data-n=prev], .movebar [data-n=next]');
    if (!button) return;
    const repeat = () => {
      if (!button.isConnected) return;
      held = button;
      button.click();
      timer = setTimeout(repeat, HOLD_PACE);
    };
    timer = setTimeout(repeat, HOLD_DELAY);
  });
  for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, release);
  // Le doigt qui se lève après un défilement ne doit pas jouer un coup de plus.
  addEventListener(
    'click',
    (event) => {
      if (!event.isTrusted || !held) return;
      if (held.contains(event.target)) event.stopPropagation();
      held = null;
    },
    true,
  );
  addEventListener('keydown', (event) => {
    const step = { ArrowLeft: 'prev', ArrowRight: 'next' }[event.key];
    if (!step || event.target.closest('textarea,select,input,.dialog')) return;
    stopAutoplay();
    const buttons = [...document.querySelectorAll(`.movebar [data-n=${step}]`)];
    buttons.find((button) => button.offsetParent)?.click();
  });
}
