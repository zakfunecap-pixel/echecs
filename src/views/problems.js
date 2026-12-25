// « Problèmes » : trouver toute la suite gagnante, avec un score qui monte et qui descend.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawChances } from '../bar.js';
import { arrowLegend, drawBoard } from '../board.js';
import { lineChart } from '../chart.js';
import { fromUci } from '../chess/analysis.js';
import { analysisOf } from '../chess/evaluations.js';
import {
  dailyProblem,
  EXTRA_THEMES,
  findProblem,
  OPENING_THEMES,
  pickProblem,
  THEME_FAMILIES,
  THEMES,
} from '../chess/problems.js';
import { seenProblems } from '../chess/session.js';
import { mainRating } from '../chess/pace.js';
import { createWhy, explainTried, sentence } from '../chess/why.js';
import { capital, spoken } from '../chess/words.js';
import { keepCurrent, loadRecord, recordDaily, recordProblem, recordStage } from '../data/problemRecord.js';
import { starsHtml } from '../data/skills.js';
import { $, dockButton, esc, icon, plural } from '../dom.js';
import { react } from '../fun.js';
import { drawSteps, initSteps, startAutoplay, stepTo } from '../steps.js';
import { insights } from '../insights.js';
import { t } from '../i18n.js';
import { createMoveInput } from '../moveInput.js';
import { state } from '../state.js';
import { subnav } from './subnav.js';
import {
  continueIn,
  createOverlay,
  doneTag,
  overText,
  ownIn,
  playIn,
  positionIn,
  turnIn,
} from './explorer.js';

const START_DELAY = 600;
const REPLY_DELAY = 650;
const DEFAULT_RATING = 900;
const START_BONUS = 150; // un problème se cherche sans pendule : on part un peu au-dessus du classement

/**
 * Problème en cours, ou null :
 *   problem, chess, step (prochain coup de problem.moves), theme, isReplay
 *   mode      'wait' (l'adversaire joue), 'play', 'retry', 'done'
 *   isSettled le résultat est déjà compté ; change : points gagnés ou perdus
 *   isHelped  indice demandé
 *   back      coups remontés avec ◀, sans effet sur le résultat
 */
let run = null;
let record = null;
let token = 0; // change à chaque action : une suite devenue inutile s'arrête

const pause = (delay) => new Promise((resolve) => setTimeout(resolve, delay));

export function closeProblems() {
  token++;
  free.close();
  run = stage = null;
}

/**
 * @param {string} key '' pour le menu, sinon « suite », « jour », « rates », « parcours », « etape-<n> » ou un thème
 * @returns {Promise<string>} titre de l'écran
 */
export async function openProblems(key = '') {
  stopBackground();
  closeProblems();
  const my = token;
  if (key) $('qHead').innerHTML = $('qButtons').innerHTML = $('qText').innerHTML = '';
  const rating = mainRating();
  record = await loadRecord(rating ? rating + START_BONUS : DEFAULT_RATING);
  if (my !== token) return '';
  const stage = key.match(/^etape-(\d+)$/)?.[1];
  if (stage && +stage <= openStages()) {
    startStage(+stage);
    return t`Étape ${stage}`;
  }
  if (key === 'parcours') {
    drawPath();
    return t`Le parcours`;
  }
  if (key === 'jour') {
    startProblem('', 'daily');
    return t`Problème du jour`;
  }
  if (key === 'rates' && record.missed.length) {
    startProblem('', 'replay');
    return t`À refaire`;
  }
  if (key === 'suite' || nameOf(key)) {
    startProblem(key === 'suite' ? '' : key);
    return nameOf(key) || t`Problèmes`;
  }
  drawMenu();
  return t`Problèmes`;
}

// ---------- Menu ----------

const nameOf = (theme) => (THEMES[theme] || EXTRA_THEMES[theme] || OPENING_THEMES[theme])?.name;
const ideaOf = (themes) => themes.map((theme) => (THEMES[theme] || EXTRA_THEMES[theme])?.idea).find(Boolean);

function themeTile(key) {
  const [good, tried] = record.themes[key] || [0, 0];
  return `
    <button class="tile" data-go="problemes-${key}" data-theme="${key}">
      <strong>${nameOf(key)}</strong>
      <small>${tried ? t`${good} réussi${plural(good)} sur ${tried}` : t`À découvrir`}</small>
    </button>`;
}

const familyHtml = ({ name, icon: symbol, themes }, i) => `
  <details class="family"${i ? '' : ' open'}>
    <summary><span class="badge">${icon(symbol)}</span><strong>${name}</strong><small>${t`${themes.length} thèmes`}</small></summary>
    <div class="tiles">${themes.map(themeTile).join('')}</div>
  </details>`;

function hideBoard() {
  $('qChances').hidden = $('qBoard').hidden = $('qBar').hidden = $('qSteps').hidden = true;
  $('qHead').innerHTML = $('qButtons').innerHTML = '';
  $('qHead').hidden = $('qButtons').hidden = false;
}

const isToday = (time) => new Date(time).toDateString() === new Date().toDateString();

const tile = (go, symbol, title, text) => `
  <button class="tile" data-go="${go}">
    <span class="badge">${icon(symbol)}</span><strong>${title}</strong><small>${esc(text)}</small>
  </button>`;

function drawMenu() {
  hideBoard();
  const { rating, best, bestStreak, count, solved, history, missed, daily } = record;
  const dailyText =
    !daily || !isToday(daily.time)
      ? t`Le même toute la journée`
      : daily.isSolved
        ? t`Réussi, reviens demain`
        : t`Raté, la solution t’attend`;
  const steps = Object.keys(record.path || {}).length;
  const openings = { name: t`Par ouverture`, icon: 'book', themes: Object.keys(OPENING_THEMES) };
  $('qText').innerHTML = `
    ${subnav('problemes', 'problemes')}
    <div class="hero plain">
      <span class="tag">${t`Ton score`}</span>
      <h2 class="score">${rating}</h2>
      <p>${count ? t`${solved} réussi${plural(solved)} sur ${count}. Record : ${best}. Meilleure série : ${bestStreak}.` : t`Il s’ajuste vite : après une quinzaine de problèmes, ils seront à ton niveau.`}</p>
      <button class="big" data-go="problemes-suite">${count ? t`Continuer` : t`Commencer`}</button>
    </div>
    <div class="tiles four" style="margin-top:12px">
      ${tile('problemes-jour', 'calendar', t`Problème du jour`, dailyText)}
      ${tile('problemes-parcours', 'path', t`Le parcours`, t`${steps} étape${plural(steps)} sur ${STAGES}`)}
      ${tile('eclair', 'bolt', t`Série éclair`, t`Trois minutes de tactique`)}
      ${tile('eclair-survie', 'heart', t`Survie`, t`Sans pendule, une seule vie`)}
    </div>
    ${missed.length ? `<button class="wide" style="margin-top:10px" data-go="problemes-rates" data-replay>${t`Refaire mes problèmes ratés (${missed.length})`}</button>` : ''}
    <h2>${t`Choisir un thème`}</h2>
    ${[...THEME_FAMILIES, openings].map(familyHtml).join('')}
    ${history.length > 1 ? `<h2>${t`Ton évolution`}</h2>${lineChart(history, { label: t`Score aux problèmes`, id: 'problemes' })}` : ''}
    <p class="fine">${t`Problèmes : base publique de Lichess (CC0), tirés de vraies parties.`}</p>`;
}

// ---------- Le parcours : des étapes de plus en plus dures ----------

const STAGES = 36;
const STAGE_SIZE = 6;
const ratingOf = (stage) => 450 + (stage - 1) * 45;

/** Dernière étape ouverte : celles sous le score de l'utilisateur le sont d'office, inutile de refaire les bases. */
function openStages() {
  const done = Math.max(0, ...Object.keys(record.path || {}).map(Number));
  const own = Math.floor((record.rating - 200 - ratingOf(1)) / 45) + 1;
  return Math.min(STAGES, Math.max(1, done + 1, own));
}

function drawPath() {
  hideBoard();
  const { path = {} } = record;
  const last = openStages();
  const cells = Array.from({ length: STAGES }, (_, i) => {
    const stage = i + 1;
    const stars = path[stage];
    const state = stars ? ' done' : stage === last ? ' now' : '';
    return `
      <button class="stage${state}" data-go="problemes-etape-${stage}"${stage > last ? ' disabled' : ''} aria-label="${t`Étape ${stage}`}">
        <b>${stage}</b>${stars ? starsHtml(stars) : `<small>${ratingOf(stage)}</small>`}
      </button>`;
  });
  $('qText').innerHTML = `
    <p>${t`${STAGE_SIZE} problèmes par étape, de plus en plus durs. Sans faute : trois étoiles.`}</p>
    <div class="stages">${cells.join('')}</div>`;
  $('qButtons').innerHTML =
    `<button class="main big" data-go="problemes-etape-${last}">${t`Jouer l’étape ${last}`}</button>`;
  $('qText').querySelector('.now')?.scrollIntoView({ block: 'center' });
}

let stage = null; // { number, done, wrong }

function startStage(number) {
  stage = { number, done: 0, wrong: 0 };
  startProblem('', 'stage');
}

const starsOf = (wrong) => (wrong > 2 ? 1 : 3 - Math.min(2, wrong));

function endStage() {
  const { number, wrong } = stage;
  const stars = starsOf(wrong);
  recordStage(number, stars);
  stage = null;
  token++;
  run = null;
  hideBoard();
  react(stars === 3 ? 'perfect' : 'good');
  $('qText').innerHTML = `
    <div class="hero plain" style="text-align:center">
      <span class="tag">${t`Étape ${number}`}</span>
      <h2 style="font-size:44px">${starsHtml(stars)}</h2>
      <p>${stars === 3 ? t`Sans faute : trois étoiles !` : t`${wrong} faute${plural(wrong)}. Refais-la quand tu veux pour les trois étoiles.`}</p>
    </div>`;
  $('qButtons').innerHTML =
    dockButton('path', t`Le parcours`) +
    dockButton('stageAgain', t`Recommencer`) +
    (number < STAGES ? dockButton('stageNext', t`Étape suivante`, 'main') : '');
  $('qButtons').dataset.stage = number;
}

// ---------- Déroulement ----------

/** Problème laissé sans réponse la dernière fois, s'il est du thème demandé. */
async function unfinished(theme) {
  const { current } = record;
  if (!current || (theme && current.theme !== theme)) return null;
  return findProblem(current).catch(() => null);
}

/** @param {''|'replay'|'daily'|'stage'} [kind] problème raté à refaire, problème du jour, ou étape du parcours */
async function startProblem(theme, kind = '') {
  const my = ++token;
  const isDaily = kind === 'daily';
  // Déjà fait aujourd'hui : on peut le revoir, sans que le score bouge.
  const isReplay = kind === 'replay' || (isDaily && Boolean(record.daily && isToday(record.daily.time)));
  let problem;
  try {
    const { advice } = await insights();
    const seen = new Set([...record.seen, ...(await seenProblems())]);
    if (isDaily) problem = isReplay ? await findProblem(record.daily) : await dailyProblem(record.rating);
    else if (isReplay) problem = record.missed.length && (await findProblem(record.missed.at(-1)));
    else if (kind === 'stage')
      problem = await pickProblem({ rating: ratingOf(stage.number) + 8 * stage.done, seen });
    else {
      problem =
        (await unfinished(theme)) ||
        (await pickProblem({ rating: record.rating, seen, theme, weakness: advice }));
    }
  } catch {
    if (my === token) say(t`Il me faut Internet pour charger d’autres problèmes de ce type.`);
    return;
  }
  if (my !== token) return;
  if (!problem) {
    drawMenu();
    if (!kind) say(t`Tu as fait tous les problèmes de ce thème !`);
    return;
  }
  free.close();
  input.reset();
  if (!kind) keepCurrent(problem, theme);
  const chess = new Chess(problem.fen);
  run = {
    problem,
    theme,
    kind,
    isReplay,
    chess,
    side: chess.turn() === 'w' ? 'b' : 'w',
    step: 0,
    mode: 'wait',
    title: t`Regarde bien…`,
    text: '',
    arrow: null,
    marked: null,
    isBad: false,
    isSettled: false,
    isHelped: false,
    change: 0,
    back: 0,
  };
  $('qChances').hidden = $('qBoard').hidden = $('qBar').hidden = $('qSteps').hidden = false;
  scrollTo(0, 0);
  draw();
  await pause(START_DELAY);
  if (my !== token) return;
  playNext();
  ask(t`À toi de jouer`, t`Ton adversaire vient de jouer ${spoken(chess.history().at(-1))}.`);
}

function say(text) {
  $('qHead').insertAdjacentHTML('afterbegin', `<p class="note">${esc(text)}</p>`);
}

const playNext = () => run.chess.move(fromUci(run.problem.moves[run.step++]));

function ask(title, text) {
  Object.assign(run, { mode: 'play', title, text, back: 0, isBad: false, arrow: null, marked: null });
  draw();
}

function settle(isSolved) {
  if (run.isSettled) return;
  run.isSettled = true;
  const { problem, isHelped, isReplay } = run;
  run.change = recordProblem(problem, { isSolved, isHelped, isReplay });
  if (run.kind === 'daily' && !isReplay) recordDaily(problem, isSolved);
  if (run.kind === 'stage') {
    stage.done++;
    stage.wrong += Number(!isSolved || isHelped);
  }
}

async function tryMove(move) {
  const my = token;
  const { chess, problem } = run;
  const played = chess.move(move);
  // Plusieurs mats peuvent exister : tous sont justes.
  const isRight = played.lan === problem.moves[run.step] || chess.isCheckmate();
  Object.assign(run, { marked: null, arrow: null, isBad: !isRight });
  if (!isRight) {
    settle(false);
    if (run.step === 1) run.tried = played.lan;
    Object.assign(run, { mode: 'retry', title: t`Pas celui-là`, text: t`Il y a plus fort. Regarde encore.` });
    react('mistake');
    draw();
    return;
  }
  run.step++;
  if (run.step >= problem.moves.length || chess.isCheckmate()) {
    settle(true);
    finish(run.change > 0 ? t`Bravo !` : t`Trouvé !`);
    react('good');
    return;
  }
  Object.assign(run, { mode: 'wait', title: t`Oui !`, text: t`Continue…` });
  react('tick');
  draw();
  await pause(REPLY_DELAY);
  if (my !== token) return;
  playNext();
  ask(t`Et maintenant ?`, '');
}

/** Résume l'idée : le premier coup de la solution, et ce qu'il fait. */
function finish(title) {
  const history = run.chess.history({ verbose: true });
  const key = history[1];
  Object.assign(run, {
    mode: 'done',
    title,
    text: sentence(key, history[0]),
    arrow: null,
    isBad: false,
  });
  draw();
}

function retry() {
  run.chess.undo();
  ask(t`Essaie encore`, '');
}

function hint() {
  run.isHelped = true;
  const square = run.problem.moves[run.step].slice(0, 2);
  run.marked = { from: square, to: square };
  run.text = t`Joue la pièce surlignée.`;
  draw();
}

/** Déroule la solution. Tout est déjà joué : on peut mettre en pause, reculer ou passer à la suite. */
function showSolution() {
  token++;
  settle(false);
  if (run.mode === 'retry') run.chess.undo();
  input.reset();
  const left = run.problem.moves.length - run.step;
  while (run.step < run.problem.moves.length) playNext();
  Object.assign(run, { back: left, marked: null });
  finish(t`La solution`);
  react('help');
  startAutoplay($('qSteps'));
}

/** Explication du premier coup de la solution, image par image. */
function openWhy() {
  const { problem, tried } = run;
  const chess = new Chess(problem.fen);
  chess.move(fromUci(problem.moves[0]));
  const my = run;
  run.why = createWhy({
    fen: chess.fen(),
    moves: problem.moves.slice(1),
    tried,
    idea: ideaOf(problem.themes),
    analyse: analysisOf,
    onChange: () => run === my && draw(),
  });
  draw();
}

/** « Pourquoi pas ? » : ce qui ne va pas dans le coup essayé, sans donner la solution. */
function openWhyNot() {
  const move = run.chess.history({ verbose: true }).at(-1);
  const my = run;
  run.why = createWhy({
    explain: explainTried,
    loading: t`Ton coup`,
    fen: move.before,
    tried: move.lan,
    analyse: analysisOf,
    onChange: () => run === my && draw(),
  });
  draw();
}

function closeWhy() {
  // On reste sur la position regardée, si elle fait partie de la solution.
  const history = run.chess.history({ verbose: true });
  const index = history.findIndex(({ after }) => after === run.why.step.fen);
  Object.assign(run, { why: null, back: index < 0 ? 0 : history.length - 1 - index });
  draw();
}

function browse(back) {
  input.reset();
  run.back = back;
  draw();
}

// ---------- Affichage ----------

const input = createMoveInput($('qBoard'), {
  position: () => (free.isOpen ? positionIn(free.current) : new Chess(run.shown)),
  side: () => {
    if (!run) return null;
    if (free.isOpen) return turnIn(free.current);
    if (isAnswering()) return run.side;
    return canExplore() ? run.shown.split(' ')[1] : null;
  },
  own: () => (free.isOpen ? ownIn(free.current) : null),
  onWait: () => free.current.takeHand(),
  onMove: (move) => {
    if (free.isOpen) playIn(free.current, move);
    else if (isAnswering()) tryMove(move);
    else playIn(explore(), move);
  },
  redraw: () => draw(),
});

const isAnswering = () => run.mode === 'play' && !run.back;

const canContinue = () => run.mode === 'done' && !run.chess.isGameOver();

/** Tant que la réponse est attendue, l'échiquier ne sert qu'à répondre. Ensuite, on y essaie ce qu'on veut. */
const canExplore = () => /done|retry/.test(run.mode);

// Échiquier libre par-dessus le problème : « Revenir au problème » le retrouve tel quel.
const free = createOverlay(
  { board: $('qBoard'), bar: $('qChances'), steps: $('qSteps'), panel: $('qText'), tools: $('qTools') },
  {
    quit: () => t`Revenir au problème`,
    redraw: () => draw(),
    done: () => (run.mode === 'done' ? t`Problème terminé` : ''),
    next: { text: () => nextText(), run: () => goNext() },
  },
);

/** Ouvre l'échiquier libre sur la position affichée, avec les coups qui y mènent. */
function explore() {
  const { shown, side, chess, problem, why } = run;
  const moves = chess.history({ verbose: true });
  const index = why ? 0 : moves.findIndex(({ after }) => after === shown) + 1;
  if (!index && shown !== problem.fen) return free.open({ fen: shown, side });
  return free.open({ fen: problem.fen, side, moves, index });
}

/** « Continuer la partie » après le problème : d'abord ce qu'il reste de la solution, puis sa propre partie. */
function continueGame() {
  if (run.why) {
    Object.assign(run, { why: null, back: 0 });
    draw();
  }
  continueIn(explore());
  draw();
}

const button = dockButton;

const nextText = () =>
  run.kind === 'stage' && stage.done >= STAGE_SIZE
    ? t`Voir mes étoiles`
    : run.kind === 'daily'
      ? t`D’autres problèmes`
      : t`Problème suivant`;

function goNext() {
  const { kind, theme } = run;
  if (kind === 'stage' && stage.done >= STAGE_SIZE) endStage();
  else if (kind === 'daily') location.hash = 'problemes-suite';
  else startProblem(theme, kind);
}

const goButton = () => button('go', t`Continuer la partie`);

function buttonsFor(length) {
  const { mode, back, why, chess } = run;
  const isOver = chess.isGameOver();
  if (why) {
    drawSteps($('qSteps'), { noBack: why.isFirst, noForward: why.isLast, text: why.step.text });
    return mode === 'done'
      ? button('whyClose', t`Fermer`) + (isOver ? '' : goButton()) + button('next', nextText(), 'main')
      : button('whyClose', t`Fermer l’explication`, 'wide');
  }
  const isBusy = mode === 'wait';
  drawSteps($('qSteps'), {
    isBusy,
    noBack: isBusy || back === length,
    noForward: isBusy || (!back && !canContinue()),
    noLast: isBusy || !back,
    isPausePoint: !back,
  });
  if (isBusy) return '';
  if (mode === 'done')
    return (
      button('why', t`À quoi sert ce coup ?`) +
      (isOver ? button('free', t`Essayer mes coups`) : button('follow', t`Voir la suite`) + goButton()) +
      button('next', nextText(), 'main')
    );
  if (back) return button('now', t`Revenir à la position`, 'wide');
  const solution = button('solution', t`Voir la solution`);
  return mode === 'play'
    ? button('hint', t`Indice`) + solution
    : button('whyNot', t`Pourquoi pas ?`) +
        solution +
        button('free', t`Essayer mes coups`) +
        button('retry', t`Réessayer`, 'main');
}

function drawBar() {
  const { change, isSettled, isReplay } = run;
  const sign = change > 0 ? '+' : '−';
  const points =
    isSettled && change
      ? `<span class="${change > 0 ? 'good' : 'bad'}">${sign}${Math.abs(change)}</span>`
      : '';
  if (run.kind === 'stage') {
    const dots = Array.from(
      { length: STAGE_SIZE },
      (_, i) => `<i class="${i < stage.done ? 'on' : ''}"></i>`,
    );
    $('qBar').innerHTML =
      `<span class="levels steps6">${dots.join('')}</span>${starsHtml(starsOf(stage.wrong))}`;
    return;
  }
  $('qBar').innerHTML = isReplay
    ? `<strong>${run.kind === 'daily' ? t`Problème du jour` : t`À refaire`}</strong>`
    : `<strong>${record.rating} ${points}</strong><span>${t`Série : ${record.streak}`}</span>`;
}

function drawWhy() {
  const { fen, last, arrows, title, text } = run.why.step;
  run.shown = fen;
  drawChances($('qChances'), fen);
  drawBoard({ element: $('qBoard'), fen, last, arrows, flip: run.side === 'b' });
  input.decorate();
  $('qHead').innerHTML = `<h2>${esc(title)}</h2>`;
  $('qText').innerHTML = `<p>${esc(text)}</p>${arrowLegend(arrows)}`;
  $('qButtons').innerHTML = buttonsFor(0);
}

function draw() {
  if (!run || state.view !== 'problems') return;
  $('qHead').hidden = $('qButtons').hidden = free.isOpen;
  if (free.isOpen) {
    free.draw();
    input.decorate();
    return;
  }
  if (run.why) return drawWhy();
  const { chess, side, mode, arrow, marked, isBad, back, problem } = run;
  const history = chess.history({ verbose: true });
  const shown = history.length - back; // coups déjà joués à l'endroit affiché
  const last = history[shown - 1];
  const fen = last ? last.after : problem.fen;
  run.shown = fen;
  const isPast = back > 0 && mode !== 'done';
  const title = !isPast ? run.title : last ? capital(spoken(last.san)) : t`Juste avant`;
  const text = isPast ? t`Rejoue le coup avec la flèche de droite.` : run.text;
  const upcoming = mode === 'done' && history[shown]; // la solution se relit avec une flèche avant chaque coup
  const arrows = upcoming
    ? [{ ...upcoming, role: upcoming.color === side ? 'best' : 'reply' }]
    : arrow && !back
      ? [arrow]
      : [];
  drawChances($('qChances'), fen);
  drawBoard({
    element: $('qBoard'),
    fen,
    last: (!back && marked) || last,
    bad: isBad && !back,
    arrows,
    flip: side === 'b',
  });
  input.decorate();
  drawBar();
  const color = mode === 'retry' ? 'bad' : mode === 'done' && title !== t`La solution` ? 'good' : '';
  const names = problem.themes.map(nameOf).filter(Boolean);
  const tags =
    mode === 'done' ? `<p>${names.map((name) => `<span class="tag">${name}</span>`).join(' ')}</p>` : '';
  const finished = mode === 'done' ? doneTag(t`Problème terminé`) : '';
  $('qHead').innerHTML = `${finished}<h2 class="${color}">${esc(title)}</h2>`;
  $('qText').innerHTML = `
    <p>${esc(text)}</p>
    ${mode === 'done' && !back && chess.isGameOver() ? `<p><strong>${overText(chess)}</strong></p>` : ''}
    ${arrowLegend(arrows)}
    <small>${t`Tu as les ${side === 'w' ? t`blancs` : t`noirs`}.${mode === 'done' ? t` Difficulté : ${problem.rating}.` : ''}`}</small>
    ${tags}`;
  $('qButtons').innerHTML = buttonsFor(history.length);
}

export function initProblemsView() {
  const actions = {
    hint,
    retry,
    solution: showSolution,
    now: () => browse(0),
    why: openWhy,
    whyClose: closeWhy,
    whyNot: openWhyNot,
    next: goNext,
    go: continueGame,
    follow: () => explore().demonstrate(),
    path: () => (location.hash = 'problemes-parcours'),
    stageAgain: () => startStage(+$('qButtons').dataset.stage),
    stageNext: () => (location.hash = `problemes-etape-${+$('qButtons').dataset.stage + 1}`),
    free: () => {
      explore();
      draw();
    },
  };
  const walk = (step) => {
    const { why } = run;
    input.reset();
    if (free.isOpen) return free.step(step);
    if (why) return why.goTo(stepTo(step, why.index, why.count));
    const count = run.chess.history().length;
    // Une fois la solution vue, ▶ continue : le moteur joue la suite.
    if (step === 'next' && !run.back && canContinue()) return explore().next();
    browse(count - stepTo(step, count - run.back, count));
  };
  initSteps($('qSteps'), walk, () => {
    if (free.isOpen) return free.togglePlay();
    if (!run || run.back || run.why || !canContinue()) return false;
    explore().demonstrate();
    return true;
  });
  $('qButtons').onclick = (event) => actions[event.target.closest('button')?.dataset.act]?.();
}
