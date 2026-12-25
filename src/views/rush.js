// « Série éclair » : le plus de tactiques possible en trois minutes, fin à la troisième erreur.
//
// Chaque exercice n'a qu'un bon premier coup : la réponse est vérifiée sans moteur, donc aussitôt.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawBoard } from '../board.js';
import { fromUci } from '../chess/analysis.js';
import { describeMove } from '../chess/lines.js';
import { rushPuzzles } from '../chess/session.js';
import { PROMPTS } from '../chess/themes.js';
import { recordActivity } from '../data/activity.js';
import { storage } from '../data/storage.js';
import { $, esc, plural } from '../dom.js';
import { react } from '../fun.js';
import { drawSteps, initSteps } from '../steps.js';
import { createMoveInput } from '../moveInput.js';
import { state } from '../state.js';
import { capital, spoken } from '../chess/words.js';
import { t } from '../i18n.js';
import { continueIn, createOverlay, ownIn, playIn, positionIn, turnIn } from './explorer.js';

/** duration : ms, 0 sans pendule ; lives : erreurs permises ; themes : thèmes imposés, voir rushPuzzles. */
const MODES = {
  trois: { name: t`3 minutes`, duration: 180_000, lives: 3, text: t`Trois minutes, trois erreurs` },
  cinq: { name: t`5 minutes`, duration: 300_000, lives: 3, text: t`Cinq minutes, trois erreurs` },
  mats: {
    name: t`Mats`,
    duration: 180_000,
    lives: 3,
    text: t`Que des mats, en trois minutes`,
    themes: ['mateIn1', 'mateIn2'],
  },
  survie: { name: t`Survie`, duration: 0, lives: 1, text: t`Sans pendule : une erreur et c’est fini` },
};
const FIRST_MODE = 'trois';
/** Où chaque record est gardé. Le premier garde sa place d'avant : ses records datent de la première version. */
const PLACE = { cinq: 'five', mats: 'mates', survie: 'survival' };
const FLASH = 350; // ms, pour voir son coup avant la position suivante
const REVEAL = 1400;
const KEPT_RUNS = 30;
const KEPT_SEEN = 5000;

/** Série en cours : { puzzles, index, score, missed, end, chess, last, arrow, isBad, locked, result } */
let run = null;
let results = null; // fin de la dernière série : { html, missed }, pour y revenir après avoir continué une position
let mode = FIRST_MODE;
let timer = 0;
let token = 0;

const recordIn = (saved, name) => (PLACE[name] ? saved?.[PLACE[name]] : saved) || { best: 0, runs: [] };
export const bestScore = async (name = FIRST_MODE) => recordIn(await storage.get('eclair'), name).best || 0;

/** @param {string} [key] « survie » pour ce mode, sinon trois minutes */
export function openRush(key) {
  stopBackground();
  mode = MODES[key] ? key : FIRST_MODE;
  closeRush();
  drawStart();
}

export function closeRush() {
  token++;
  clearInterval(timer);
  free.close();
  run = results = null;
}

const modeButtons = () => `
  <div class="seg" role="group" aria-label="${t`Quelle série ?`}" style="margin-bottom:12px">${Object.entries(
    MODES,
  )
    .map(([key, { name }]) => `<button data-mode="${key}" aria-pressed="${key === mode}">${name}</button>`)
    .join('')}</div>`;

async function drawStart() {
  results = null;
  const best = await bestScore(mode);
  if (run || state.view !== 'rush') return;
  $('rBoard').hidden = $('rBar').hidden = $('rSteps').hidden = true;
  $('rPanel').innerHTML = `
    ${modeButtons()}
    <div class="hero">
      <span class="tag">${t`Record : ${best}`}</span>
      <h2>${MODES[mode].text}</h2>
      <p>${t`Trouve le meilleur coup. Les positions deviennent plus difficiles à chaque fois.`}</p>
      <button class="big" data-act="start">${t`C'est parti`}</button>
    </div>`;
}

async function start() {
  const my = ++token;
  const puzzles = await rushPuzzles(MODES[mode]).catch(() => []);
  if (my !== token) return;
  if (!puzzles.length) {
    $('rPanel').innerHTML =
      `<p class="note">${t`Les exercices ne se chargent pas. Vérifie ta connexion.`}</p>`;
    return;
  }
  const { duration, lives } = MODES[mode];
  results = null;
  run = { puzzles, index: -1, score: 0, missed: [], lives, end: duration ? Date.now() + duration : Infinity };
  if (duration) timer = setInterval(tick, 200);
  $('rBoard').hidden = $('rBar').hidden = $('rSteps').hidden = false;
  nextPuzzle();
}

function tick() {
  if (Date.now() >= run.end) finish();
  else drawBar();
}

function nextPuzzle() {
  run.index++;
  if (run.index >= run.puzzles.length) return finish();
  input.reset();
  const puzzle = run.puzzles[run.index];
  Object.assign(run, {
    puzzle,
    chess: new Chess(puzzle.fen),
    last: puzzle.last || null,
    hasPlayed: false,
    isBack: false,
    arrow: null,
    isBad: false,
    locked: false,
  });
  draw();
}

function play(move) {
  const my = token;
  const { chess, puzzle } = run;
  const played = chess.move(move);
  const isRight = played.lan === puzzle.line[0] || chess.isCheckmate();
  Object.assign(run, { last: played, isBad: !isRight, locked: true, hasPlayed: true });
  recordActivity('probleme');
  react(isRight ? 'tick' : 'mistake');
  if (isRight) run.score++;
  else {
    run.missed.push(puzzle);
    chess.undo();
    run.last = puzzle.last || null;
    run.arrow = fromUci(puzzle.line[0]);
    run.end += REVEAL; // le temps de lire la solution ne compte pas
  }
  draw();
  setTimeout(
    () => {
      if (my !== token || !run) return;
      if (run.missed.length >= run.lives) finish();
      else nextPuzzle();
    },
    isRight ? FLASH : REVEAL,
  );
}

async function finish() {
  clearInterval(timer);
  token++;
  const { score, missed, puzzles, index } = run;
  run = null;
  const saved = (await storage.get('eclair')) || { best: 0, runs: [] };
  const previous = recordIn(saved, mode);
  const isRecord = score > previous.best;
  const result = {
    best: Math.max(score, previous.best),
    runs: [{ at: Date.now(), score }, ...previous.runs].slice(0, KEPT_RUNS),
  };
  await storage.set('eclair', {
    ...saved,
    ...(PLACE[mode] ? { [PLACE[mode]]: result } : result),
    // Ces positions ne reviendront plus, ni ici ni ailleurs.
    seen: [...(saved.seen || []), ...puzzles.slice(0, index + 1).map(({ id }) => id)].slice(-KEPT_SEEN),
  });
  if (state.view !== 'rush') return;
  if (isRecord) react('record');
  const recent = previous.runs.slice(0, 5).map((entry) => entry.score);
  const html = `
    ${modeButtons()}
    <div class="hero">
      <span class="tag">${isRecord ? t`Nouveau record !` : t`Record : ${previous.best}`}</span>
      <h2>${t`${score} tactique${plural(score)} trouvée${plural(score)}`}</h2>
      <p>${recent.length ? t`Tes dernières séries : ${recent.join(', ')}.` : t`À toi de battre ce score.`}</p>
      <button class="big" data-act="start">${t`Recommencer`}</button>
    </div>
    ${missed.length ? `<h2>${t`À revoir`}</h2>` : ''}
    <div class="group">${missed
      .map(({ fen, line, theme }, i) => {
        const move = new Chess(fen).move(fromUci(line[0]));
        return `
          <button class="row" data-missed="${i}">
            <span class="bd mini" data-board="${i}"></span>
            <span><strong>${t`Il fallait jouer ${esc(spoken(move.san))}`}</strong><small>${esc(PROMPTS[theme] || `${capital(describeMove(move))}.`)}</small><span class="tag">${move.san.endsWith('#') ? t`Voir sur l'échiquier` : t`Continuer la partie`}</span></span>
          </button>`;
      })
      .join('')}</div>`;
  results = { html, missed };
  drawResults();
}

function drawResults() {
  if (!results || state.view !== 'rush') return;
  const { html, missed } = results;
  $('rBoard').hidden = $('rChances').hidden = $('rBar').hidden = $('rSteps').hidden = true;
  $('rPanel').innerHTML = html;
  for (const element of $('rPanel').querySelectorAll('[data-board]')) {
    const { fen, line } = missed[element.dataset.board];
    drawBoard({ element, fen, arrow: fromUci(line[0]), flip: fen.split(' ')[1] === 'b' });
  }
}

const input = createMoveInput($('rBoard'), {
  position: () => (free.isOpen ? positionIn(free.current) : run.chess),
  side: () => {
    if (free.isOpen) return turnIn(free.current);
    return run && !run.locked && !run.isBack ? run.chess.turn() : null;
  },
  own: () => (free.isOpen ? ownIn(free.current) : null),
  onWait: () => free.current.takeHand(),
  onMove: (move) => (free.isOpen ? playIn(free.current, move) : play(move)),
  redraw: () => (free.isOpen ? drawFree() : draw()),
});

// Une fois la série finie, chaque position ratée se continue sur un échiquier libre.
const free = createOverlay(
  { board: $('rBoard'), bar: $('rChances'), steps: $('rSteps'), panel: $('rPanel'), tools: $('rTools') },
  { quit: () => t`Revenir à mes résultats`, redraw: () => (free.isOpen ? drawFree() : drawResults()) },
);

function drawFree() {
  if (state.view !== 'rush') return;
  $('rBoard').hidden = $('rSteps').hidden = false;
  free.draw();
  input.decorate();
}

/** Joue le coup qu'il fallait trouver, puis laisse continuer la partie. */
function continueMissed({ fen, line }) {
  const chess = new Chess(fen);
  const move = chess.move(fromUci(line[0]));
  input.reset();
  continueIn(free.open({ fen, side: move.color, moves: [move] }));
  scrollTo(0, 0);
}

/** ◀ montre la position avant le coup de l'adversaire, ▶ rejoue ce coup. */
function browse(isBack) {
  if (!run || run.locked) return;
  input.reset();
  run.isBack = isBack;
  draw();
}

function drawBar() {
  const { duration } = MODES[mode];
  const left = Math.min(duration / 1000, Math.max(0, Math.ceil((run.end - Date.now()) / 1000)));
  const lives = Array.from(
    { length: run.lives },
    (_, i) => `<i class="${i < run.missed.length ? 'lost' : ''}"></i>`,
  );
  $('rBar').innerHTML = `
    <strong>${run.score}</strong>
    <time class="${duration && left <= 20 ? 'bad' : ''}">${duration ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : t`Survie`}</time>
    <span class="lives" role="img" aria-label="${t`${run.lives - run.missed.length} erreurs restantes`}">${lives.join('')}</span>`;
}

function draw() {
  if (!run) return;
  const { chess, puzzle, last, arrow, isBad, hasPlayed, isBack } = run;
  const side = puzzle.fen.split(' ')[1];
  drawBoard({
    element: $('rBoard'),
    fen: isBack ? puzzle.last.before : chess.fen(),
    last: isBack ? null : last,
    arrow,
    flip: side === 'b',
  });
  input.decorate();
  drawBar();
  $('rPanel').innerHTML = `
    <h2 class="${isBad ? 'bad' : hasPlayed ? 'good' : ''}">${isBad ? t`La solution` : hasPlayed ? t`Oui !` : t`Les ${side === 'w' ? t`blancs` : t`noirs`} jouent`}</h2>
    <p>${esc(PROMPTS[puzzle.theme] || t`Trouve le meilleur coup.`)}</p>`;
  const isFrozen = !puzzle.last || run.locked || hasPlayed;
  drawSteps($('rSteps'), { noBack: isFrozen || isBack, noForward: isFrozen || !isBack, hasPlay: false });
}

export function initRushView() {
  $('rPanel').onclick = (event) => {
    const { act, mode: chosen, missed } = event.target.closest('button')?.dataset || {};
    if (act === 'start') start();
    else if (missed) continueMissed(results.missed[missed]);
    else if (chosen) {
      mode = chosen;
      drawStart();
    }
  };
  initSteps(
    $('rSteps'),
    (step) => {
      if (free.isOpen) free.step(step);
      else browse(step === 'first' || step === 'prev');
    },
    () => free.togglePlay(),
  );
}
