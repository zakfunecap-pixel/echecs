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

const DURATION = 180_000;
const LIVES = 3;
const FLASH = 350; // ms, pour voir son coup avant la position suivante
const REVEAL = 1400;
const KEPT_RUNS = 30;
const KEPT_SEEN = 5000;

/** Série en cours : { puzzles, index, score, missed, end, chess, last, arrow, isBad, locked, result } */
let run = null;
let timer = 0;
let token = 0;

export const bestScore = async () => (await storage.get('eclair'))?.best || 0;

export function openRush() {
  stopBackground();
  closeRush();
  drawStart();
}

export function closeRush() {
  token++;
  clearInterval(timer);
  run = null;
}

async function drawStart() {
  const best = await bestScore();
  if (run || state.view !== 'rush') return;
  $('rBoard').hidden = $('rBar').hidden = $('rSteps').hidden = true;
  $('rPanel').innerHTML = `
    <div class="hero">
      <span class="tag">${t`Record : ${best}`}</span>
      <h2>${t`Trois minutes, trois erreurs`}</h2>
      <p>${t`Trouve le meilleur coup le plus vite possible. Les positions deviennent plus difficiles. À la troisième erreur, la série s'arrête.`}</p>
      <button class="big" data-act="start">${t`C'est parti`}</button>
    </div>`;
}

async function start() {
  const my = ++token;
  const puzzles = await rushPuzzles().catch(() => []);
  if (my !== token) return;
  if (!puzzles.length) {
    $('rPanel').innerHTML =
      `<p class="note">${t`Les exercices ne se chargent pas. Vérifie ta connexion.`}</p>`;
    return;
  }
  run = { puzzles, index: -1, score: 0, missed: [], end: Date.now() + DURATION };
  timer = setInterval(tick, 200);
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
  recordActivity();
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
      if (run.missed.length >= LIVES) finish();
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
  const previous = (await storage.get('eclair')) || { best: 0, runs: [] };
  const isRecord = score > previous.best;
  await storage.set('eclair', {
    best: Math.max(score, previous.best),
    runs: [{ at: Date.now(), score }, ...previous.runs].slice(0, KEPT_RUNS),
    // Ces positions ne reviendront plus, ni ici ni ailleurs.
    seen: [...(previous.seen || []), ...puzzles.slice(0, index + 1).map(({ id }) => id)].slice(-KEPT_SEEN),
  });
  if (state.view !== 'rush') return;
  $('rBoard').hidden = $('rBar').hidden = $('rSteps').hidden = true;
  if (isRecord) react('record');
  const recent = previous.runs.slice(0, 5).map((entry) => entry.score);
  $('rPanel').innerHTML = `
    <div class="hero">
      <span class="tag">${isRecord ? t`Nouveau record !` : t`Record : ${previous.best}`}</span>
      <h2>${t`${score} tactique${plural(score)} trouvée${plural(score)}`}</h2>
      <p>${recent.length ? t`Tes dernières séries : ${recent.join(', ')}.` : t`Reviens demain et bats ce score.`}</p>
      <button class="big" data-act="start">${t`Recommencer`}</button>
    </div>
    ${missed.length ? `<h2>${t`À revoir`}</h2>` : ''}
    <div class="group">${missed
      .map(({ fen, line, theme }, i) => {
        const move = new Chess(fen).move(fromUci(line[0]));
        return `
          <div class="row">
            <span class="bd mini" data-board="${i}"></span>
            <span><strong>${t`Il fallait jouer ${esc(spoken(move.san))}`}</strong><small>${esc(PROMPTS[theme] || `${capital(describeMove(move))}.`)}</small></span>
          </div>`;
      })
      .join('')}</div>`;
  for (const element of $('rPanel').querySelectorAll('[data-board]')) {
    const { fen, line } = missed[element.dataset.board];
    drawBoard({ element, fen, arrow: fromUci(line[0]), flip: fen.split(' ')[1] === 'b' });
  }
}

const input = createMoveInput($('rBoard'), {
  position: () => run.chess,
  side: () => (run && !run.locked && !run.isBack ? run.chess.turn() : null),
  onMove: play,
  redraw: () => draw(),
});

/** ◀ montre la position avant le coup de l'adversaire, ▶ rejoue ce coup. */
function browse(isBack) {
  if (!run || run.locked) return;
  input.reset();
  run.isBack = isBack;
  draw();
}

function drawBar() {
  const left = Math.min(DURATION / 1000, Math.max(0, Math.ceil((run.end - Date.now()) / 1000)));
  const lives = Array.from(
    { length: LIVES },
    (_, i) => `<i class="${i < run.missed.length ? 'lost' : ''}"></i>`,
  );
  $('rBar').innerHTML = `
    <strong>${run.score}</strong>
    <time class="${left <= 20 ? 'bad' : ''}">${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</time>
    <span class="lives" role="img" aria-label="${t`${LIVES - run.missed.length} erreurs restantes`}">${lives.join('')}</span>`;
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
    const act = event.target.closest('button')?.dataset.act;
    if (act === 'start') start();
  };
  initSteps($('rSteps'), (step) => browse(step === 'first' || step === 'prev'));
}
