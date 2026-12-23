// Écran d'une partie : échiquier, avis sur chaque coup, raison de la défaite, essai de coups.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawChances } from '../bar.js';
import { arrowLegend, drawBoard } from '../board.js';
import { chancesFor, fromUci, plies, positionsOf, review, START_FEN } from '../chess/analysis.js';
import { loadBook, openingAt } from '../chess/book.js';
import { analyse } from '../chess/engine.js';
import { saveAnalysis } from '../data/collection.js';
import { $, esc, moveChip, OUTCOME, plural } from '../dom.js';
import { react, reactToGrade } from '../fun.js';
import { percent, t } from '../i18n.js';
import { drawSteps, initSteps, stepTo } from '../steps.js';
import { createMoveInput } from '../moveInput.js';
import { analyses } from '../state.js';
import {
  drawExploration,
  drawTools,
  explorationPanel,
  moveIn,
  openExploration,
  pauseOnTouch,
  playIn,
  runTool,
  stepsIn,
} from './explorer.js';
import { startTraining } from './play.js';
import { KIND, moveLabel, spoken } from '../chess/words.js';

/**
 * Partie affichée, ou null :
 *   game, moves, evs, report   données et résultat de review()
 *   ply                        demi-coup affiché (0 = départ)
 *   mode                       'moves' (coup par coup) ou 'errors' (d'une faute à l'autre, avec la solution)
 *   exploration                essai de coups ou suite du moteur, voir chess/explore.js
 *   closed                     passe à true quand on quitte l'écran
 */
let view = null;

// ---------- Ouverture et analyse ----------

/** @param {number|null} ply demi-coup à montrer d'abord, le tournant de la partie par défaut */
export function openGame(game, ply = null) {
  if (view?.game.id === game.id) return;
  closeGame();
  const moves = plies(game);
  view = {
    game,
    moves,
    ply: ply ?? moves.length,
    wantedPly: ply,
    mode: 'moves',
    evs: null,
    report: null,
    closed: false,
    opening: null,
  };
  nameOpening(view);
  view.exploration = null;

  const isOnline = /^https:\/\/www\.chess\.com\//.test(game.url);
  $('link').hidden = !isOnline;
  if (isOnline) $('link').href = game.url;
  $('why').innerHTML = $('errs').innerHTML = '';
  $('curve').hidden = $('prog').hidden = true;
  scrollTo(0, 0);

  const evs = analyses.get(game.id)?.evs;
  if (evs?.length === moves.length + 1) {
    showReport(evs);
    return;
  }
  stopBackground(); // cette partie passe devant l'analyse en arrière-plan
  drawMoves();
  draw();
  runAnalysis(view);
}

export function closeGame() {
  if (!view) return;
  view.closed = true;
  view.exploration?.stop();
  view = null;
}

async function nameOpening(target) {
  const book = await loadBook();
  if (target.closed) return;
  target.opening = openingAt([START_FEN, ...target.moves.map(({ after }) => after)], book);
  draw();
}

/** Nom de l'ouverture tant qu'on y est, puis qui s'en écarte en premier. */
function openingNote(move) {
  if (!move || !view.opening) return '';
  const { name, last } = view.opening; // la position `last` est celle d'après le coup numéro `last`
  if (view.ply > last + 1) return '';
  const text =
    move.i < last
      ? name
      : move.color === view.game.side
        ? t`Tu quittes ici les coups connus.`
        : t`Ton adversaire quitte ici les coups connus.`;
  return `<small>${esc(text)}</small>`;
}

async function runAnalysis(target) {
  const text = $('prog').querySelector('span');
  const fill = $('prog').querySelector('i');
  $('prog').hidden = false;
  text.textContent = t`Le moteur démarre…`;
  fill.style.width = 0;

  const { fens, end } = positionsOf(target.moves);
  const follow = (label) => (done, total) => {
    if (target.closed) return;
    text.textContent = `${label} : ${percent(done / total)}`;
    fill.style.width = `${(100 * done) / total}%`;
  };
  const stopped = () => target.closed;
  try {
    // Un premier avis en quelques secondes, puis l'analyse complète le corrige sans déplacer l'utilisateur.
    if (!target.report) {
      const sketch = await analyse(fens, end, follow(t`Premier avis`), stopped, true);
      if (sketch && !target.closed) showReport(sketch);
    }
    const evs = await analyse(fens, end, follow(t`Tu peux déjà regarder, j'affine l'analyse`), stopped);
    if (!evs) return;
    saveAnalysis(target.game.id, { evs });
    if (target.closed) return;
    showReport(evs);
    $('prog').hidden = true;
  } catch (error) {
    if (target.closed) return;
    text.innerHTML = `${t`L'analyse s'est arrêtée (${esc(error.message)}).`} <button id="retry">${t`Réessayer`}</button>`;
    $('retry').onclick = () => runAnalysis(target);
  }
}

function showReport(evs) {
  const { game, moves } = view;
  const isFirst = !view.report;
  const report = review(game, moves, evs);
  Object.assign(view, { evs, report });
  if (isFirst) {
    if (view.wantedPly != null) view.ply = view.wantedPly;
    else if (report.key) view.ply = report.key.i + 1;
    if (currentError()) view.mode = 'errors';
  } else if (view.mode === 'errors' && !currentError()) view.mode = 'moves'; // ce n'était pas une faute

  const titles = {
    loss: t`Pourquoi tu as perdu`,
    win: t`Ce qu'il faut retenir`,
    draw: t`Pourquoi ça finit en nulle`,
  };
  const count = report.errors.length;
  $('why').innerHTML = `
    <h2>${titles[game.outcome]}</h2>
    ${report.why.map((sentence) => `<p>${esc(sentence)}</p>`).join('')}
    <div class="nums">
      <div><b>${percent(report.accuracy / 100)}</b><span>${t`ta précision`}</span></div>
      <div><b>${percent(report.opponentAccuracy / 100)}</b><span>${t`la sienne`}</span></div>
      <div><b>${count}</b><span>${t`erreur${plural(count)} de ta part`}</span></div>
    </div>`;
  const rows = report.errors.map(
    (move) => `
      <button class="er" data-i="${move.i + 1}">
        <strong><span class="${KIND[move.kind].color}">${KIND[move.kind].text}</span> : ${esc(moveLabel(move))}</strong>
        ${esc(move.text)}
      </button>`,
  );
  $('errs').innerHTML = count
    ? `
        <h2>${t`Tes erreurs`}</h2>
        <button class="main big" data-go="seance-partie-${esc(game.id)}" style="margin-bottom:12px">${t`Refaire ces coups`}</button>
        ${rows.join('')}`
    : '';
  $('curve').hidden = false;
  drawCurve();
  drawMoves();
  draw();
}

// ---------- Position affichée ----------

/** Faute montrée dans « Mes erreurs », ou undefined si le demi-coup affiché n'en est pas une. */
const currentError = () => view.report?.errors.find((move) => move.i + 1 === view.ply);

const currentMove = () => (view.report ? view.report.moves : view.moves)[view.ply - 1];
const fenAt = (ply) => (ply ? view.moves[ply - 1].after : view.moves[0]?.before || START_FEN);

/** Position que l'on voit : essai de coups ou partie. */
function shownFen() {
  if (view.exploration) return view.exploration.fen;
  // Dans « Mes erreurs », on voit la position où il fallait trouver mieux.
  return fenAt(view.mode === 'errors' ? view.ply - 1 : view.ply);
}

function shownEvaluation() {
  return view.evs?.[view.mode === 'errors' ? view.ply - 1 : view.ply];
}

const input = createMoveInput($('board'), {
  position: () => new Chess(shownFen()),
  side: () => {
    if (!view?.report || view.exploration?.status) return null; // le moteur joue ou réfléchit
    return shownFen().split(' ')[1];
  },
  onMove: (move) => {
    if (!view.exploration) explore(shownFen());
    playIn(view.exploration, move);
  },
  redraw: () => draw(),
});

/** Commence un essai de coups à partir d'une position. Options : voir createExploration. */
function explore(fen, options) {
  leaveSideLine();
  scrollTo(0, 0);
  const target = view;
  view.exploration = openExploration(
    fen,
    view.game.side,
    () => view === target && view.exploration && draw(),
    options,
  );
}

function leaveSideLine() {
  view.exploration?.stop();
  view.exploration = null;
  input.reset();
}

/** Déroule toute seule la suite du moteur. Toucher l'échiquier l'arrête, pour jouer autre chose. */
function showLine(title, fen, evaluation) {
  explore(fen, { title, evaluation });
  view.exploration.playLine();
}

// ---------- Dessin ----------

/** Une pique en arrivant sur une faute, une seule fois tant qu'on y reste. */
function tease() {
  if (!view.report || view.exploration || view.teased === view.ply) return;
  view.teased = view.ply;
  const move = currentMove();
  if (move?.mine) {
    if (move.kind !== 'best') reactToGrade(move.kind);
  } else if (move?.kind === 'blunder') react('rival');
}

function draw() {
  tease();
  drawPlayers();
  // Pendant une suite ou un essai, l'échiquier reste à l'écran et le reste de l'analyse s'efface.
  $('game').classList.toggle('focus', Boolean(view.exploration));
  const flip = view.game.side === 'b';
  if (view.exploration) {
    drawExploration(view.exploration, { board: $('board'), bar: $('bar'), flip });
    $('verdict').innerHTML = explorationPanel(view.exploration);
    drawTools($('tools'), view.exploration, t`Revenir à la partie`);
  } else if (view.mode === 'errors') {
    const move = currentMove();
    const arrows = arrowsFor(move);
    drawBoard({ fen: move.before, last: view.moves[move.i - 1], arrows, flip });
    drawErrorPanel(move, arrows);
  } else {
    const move = currentMove();
    const bad = move?.kind === 'mistake' || move?.kind === 'blunder';
    const arrows = arrowsFor(move);
    drawBoard({ fen: shownFen(), last: move, bad, arrows, flip });
    drawMovePanel(move, arrows);
  }
  input.decorate();
  if (!view.exploration) drawEvaluationBar();
  drawCurveDot();
  for (const button of $('moves').querySelectorAll('button')) {
    button.setAttribute('aria-current', +button.dataset.i === view.ply);
  }
  drawMode();
}

/** Choix « Coup par coup » ou « Mes erreurs », et bouton du bas qui va avec. */
function drawMode() {
  const { mode, report, exploration } = view;
  const count = report?.errors.length;
  for (const button of $('mode').children) {
    button.setAttribute('aria-pressed', button.dataset.mode === mode);
  }
  const errors = $('mode').querySelector('[data-mode=errors]');
  errors.disabled = !count;
  errors.textContent = !report ? t`Analyse…` : count ? t`Mes erreurs (${count})` : t`Aucune erreur`;
  const at = place();
  const isAtEnd = at.index === at.count;
  drawSteps(
    $('steps'),
    exploration ? stepsIn(exploration) : { noBack: !at.index, noForward: isAtEnd, noLast: isAtEnd },
  );
  const [before, after] = $('jumps').children;
  before.hidden = after.hidden = !report?.errors.length;
  before.disabled = !errorAt(-1);
  after.disabled = !errorAt(1);
}

/** Une faute : ce qui a été joué, pourquoi c'est mauvais, et le bon coup en vert. */
function drawErrorPanel(move, arrows) {
  const { errors } = view.report;
  const { text, color } = KIND[move.kind];
  const best = arrows.find(({ role }) => role === 'best');
  $('verdict').innerHTML = `
    ${arrowLegend(arrows)}
    <small>${t`Erreur ${errors.indexOf(move) + 1} sur ${errors.length}`}</small>
    <h2>${esc(moveLabel(move))} <span class="${color}">${text}</span></h2>
    <p>${esc(move.blame)}</p>
    ${best ? `<p><strong>${t`Il fallait jouer ${esc(spoken(sanOf(move.before, best)))}.`}</strong></p>` : ''}
    <div class="two">
      <button data-act="best" class="main">${t`Voir la solution`}</button>
      <button data-act="punish">${t`Voir la punition`}</button>
      <button data-act="explore">${t`Essayer moi-même`}</button>
      <button data-act="train">${t`Rejouer contre l'ordi`}</button>
    </div>`;
}

const sanOf = (fen, { from, to, promotion }) => new Chess(fen).move({ from, to, promotion }).san;

function drawPlayers() {
  const { game, moves, ply } = view;
  const clockOf = (color) => {
    const seconds = moves.slice(0, ply).findLast((move) => move.color === color)?.clock;
    if (seconds == null) return '';
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  };
  const player = (color) => {
    const [name, rating] = color === 'w' ? [game.white, game.wr] : [game.black, game.br];
    return `<span>${esc(name)} <small>${esc(rating)}</small></span><time>${clockOf(color)}</time>`;
  };
  $('pTop').innerHTML = player(game.side === 'w' ? 'b' : 'w');
  $('pBot').innerHTML = player(game.side);
}

/** Les avis viennent de l'analyse de la partie, ou de l'essai de coups en cours. */
const drawEvaluationBar = () =>
  drawChances($('bar'), shownFen(), { evaluation: shownEvaluation(), canAsk: false });

/** Sur une faute : le coup joué en rouge, et celui qu'il fallait jouer en vert. */
function arrowsFor(move) {
  const best = move?.text && view.evs[move.i].best;
  if (!best || best === move.uci) return [];
  return [
    { ...move, role: 'bad', label: move.mine ? t`Ton coup` : t`Son coup` },
    { ...fromUci(best), role: 'best' },
  ];
}

/** Avis sur le coup de la partie. */
function drawMovePanel(move, arrows) {
  if (!view.report) {
    $('verdict').innerHTML =
      `${openingNote(move)}<h2>${move ? esc(moveLabel(move)) : t`Position de départ`}</h2>`;
    return;
  }
  const tryButton = `<button data-act="explore" class="wide main">${t`Essayer mes propres coups`}</button>`;
  if (!move) {
    $('verdict').innerHTML = `<h2>${t`Position de départ`}</h2><div class="two">${tryButton}</div>`;
    return;
  }
  const before = view.evs[move.i];
  const after = view.evs[move.i + 1];
  const { text, color } = KIND[move.kind];
  const isBest = before.best === move.uci;
  const comment = move.text || (isBest ? t`C'est le coup choisi par le moteur.` : t`Rien à redire.`);
  const buttons = [tryButton];
  if (!isBest && before.pv.length) {
    buttons.push(`<button data-act="best">${t`Le meilleur coup et sa suite`}</button>`);
  }
  if (after.pv.length) {
    buttons.push(
      `<button data-act="punish">${move.text ? t`La punition expliquée` : t`La suite expliquée`}</button>`,
    );
  }
  if (move.text && move.mine) {
    buttons.push(
      `<button data-act="train" class="wide">${t`Rejouer cette position contre l'ordinateur`}</button>`,
    );
  }
  $('verdict').innerHTML = `
    ${arrowLegend(arrows)}
    ${openingNote(move)}
    <h2>${esc(moveLabel(move))} <span class="${color}">${text}</span></h2>
    <p>${esc(comment)}</p>
    <div class="two">${buttons.join('')}</div>`;
}

function drawMoves() {
  const { moves, report } = view;
  let html = '';
  moves.forEach((move, i) => {
    if (move.color === 'w') html += `<span>${move.n}.</span>`;
    else if (!i) html += `<span>${move.n}.</span><span></span>`; // la partie commence par les noirs
    const kind = report && KIND[report.moves[i].kind];
    const mark = kind?.mark ? ` <span class="${kind.color}">${kind.mark}</span>` : '';
    html += `<button data-i="${i + 1}">${moveChip(move)}${mark}</button>`;
  });
  $('moves').innerHTML = html;
}

// ---------- Courbe des chances ----------

const CURVE = { top: 10, height: 110, total: 130 };
const curveY = (ply) => CURVE.top + CURVE.height * (1 - chancesFor(view.evs[ply], view.game.side) / 100);
const curveX = (ply) => ($('svg').clientWidth * ply) / Math.max(1, view.moves.length);

function drawCurve() {
  if (!view?.evs) return;
  const width = $('svg').clientWidth;
  const middle = CURVE.top + CURVE.height / 2;
  const points = view.evs.map((_, ply) => `${curveX(ply).toFixed(1)} ${curveY(ply).toFixed(1)}`).join('L');
  const errors = view.report.errors.map(
    ({ i }) => `<circle cx="${curveX(i + 1)}" cy="${curveY(i + 1)}" r="4" fill="var(--bad)"/>`,
  );
  $('svg').setAttribute('viewBox', `0 0 ${width || 340} ${CURVE.total}`);
  $('svg').innerHTML = `
    <path d="M0 ${middle}L${points}L${width} ${middle}Z" fill="var(--soft)"/>
    <line x2="${width}" y1="${middle}" y2="${middle}" stroke="var(--mut)" stroke-dasharray="3 4"/>
    <path d="M${points}" fill="none" stroke="var(--ink)" stroke-width="2"/>
    ${errors.join('')}
    <circle id="dot" r="7" fill="var(--yel)" stroke="#25141a" stroke-width="2"/>`;
}

function drawCurveDot() {
  const dot = $('dot');
  if (!dot || !view.evs) return;
  dot.setAttribute('cx', curveX(view.ply));
  dot.setAttribute('cy', curveY(view.ply));
}

// ---------- Navigation ----------

function goTo(ply) {
  leaveSideLine();
  view.ply = Math.max(0, Math.min(view.moves.length, ply));
  if (view.mode === 'errors' && !currentError()) view.mode = 'moves'; // autre coup choisi dans la liste
  if (view.mode === 'errors') view.lastError = view.ply;
  draw();
}

function setMode(mode) {
  leaveSideLine();
  const { index } = place();
  view.mode = mode;
  // « Mes erreurs » revient à la dernière faute regardée ; « Coup par coup » part de l'endroit affiché.
  if (mode === 'moves') goTo(index);
  else goTo(view.lastError || (view.report.key || view.report.errors[0]).i + 1);
}

/** Où l'on est dans ce qui est affiché : essai de coups ou partie. */
function place() {
  const { exploration, mode, ply, moves } = view;
  if (exploration) return { index: exploration.index, count: exploration.steps.length };
  // Sur une faute, l'échiquier montre la position juste avant.
  return { index: mode === 'errors' ? ply - 1 : ply, count: moves.length };
}

/** Faute précédente (-1) ou suivante (1), ou undefined. */
function errorAt(direction) {
  const { mode, ply, report } = view;
  if (!report) return undefined;
  if (direction > 0) return report.errors.find(({ i }) => i + 1 > ply);
  // En « Coup par coup », la faute qui vient d'être jouée compte : on peut y revenir.
  return report.errors.findLast(({ i }) => i + 1 < ply + (mode === 'moves' ? 1 : 0));
}

function jumpToError(direction) {
  const error = errorAt(direction);
  if (!error) return;
  view.mode = 'errors';
  goTo(error.i + 1);
}

function navigate(direction) {
  if (!view) return;
  const { index, count } = place();
  const target = stepTo(direction, index, count);
  if (view.exploration) {
    input.reset();
    moveIn(view.exploration, direction);
    return;
  }
  // Depuis une faute, on continue librement : ◀ le coup d'avant, ▶ la faute jouée.
  view.mode = 'moves';
  goTo(target);
}

const ACTIONS = {
  // Sur une faute, on repart de la position d'avant : c'est là qu'il fallait trouver mieux.
  explore: () => {
    const move = currentMove();
    explore(!view.exploration && move?.text && move.mine ? move.before : shownFen());
    draw();
    view.exploration.reply();
  },
  best: () => {
    const move = currentMove();
    showLine(t`Le meilleur coup`, move.before, view.evs[move.i]);
  },
  punish: () => {
    const move = currentMove();
    showLine(move.text ? t`La punition` : t`La suite`, move.after, view.evs[move.i + 1]);
  },
  train: () => {
    const move = currentMove();
    const name = t`position du coup ${move.n} contre ${view.game.opp}`;
    startTraining({ fen: move.before, side: view.game.side, name });
  },
  quit: () => goTo(view.ply),
};

export const gameTitle = (game) => t`${OUTCOME[game.outcome]} contre ${game.opp}`;

const showBoard = () => scrollTo({ top: 0, behavior: 'smooth' });

export function initGameView() {
  $('verdict').onclick = (event) => {
    const button = event.target.closest('button');
    if (button?.dataset.line) view.exploration.goTo(+button.dataset.line);
    else ACTIONS[button?.dataset.act]?.();
  };
  $('tools').onclick = (event) => {
    const { act } = event.target.closest('button')?.dataset || {};
    if (!act) return;
    input.reset();
    if (act === 'quit') ACTIONS.quit();
    else runTool(view.exploration, act);
  };
  pauseOnTouch($('board'), () => view?.exploration);
  initSteps($('steps'), navigate, () => {
    if (!view.exploration) return false;
    input.reset();
    return runTool(view.exploration, 'line');
  });
  $('jumps').onclick = (event) => {
    const { jump } = event.target.closest('button')?.dataset || {};
    if (jump) jumpToError(+jump);
  };
  $('moves').onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    view.mode = 'moves';
    goTo(+button.dataset.i);
    showBoard();
  };
  $('mode').onclick = (event) => {
    const { mode } = event.target.closest('button')?.dataset || {};
    if (mode) setMode(mode);
  };
  $('errs').onclick = (event) => {
    const button = event.target.closest('.er');
    if (!button) return;
    view.mode = 'errors';
    goTo(+button.dataset.i);
    showBoard();
  };
  $('svg').onpointerdown = $('svg').onpointermove = (event) => {
    if (event.type === 'pointermove' && !event.buttons) return;
    view.mode = 'moves';
    const box = $('svg').getBoundingClientRect();
    goTo(Math.round(((event.clientX - box.left) / box.width) * view.moves.length));
  };
  $('svg').onpointerup = showBoard;
  new ResizeObserver(() => {
    if (!view?.evs) return;
    drawCurve();
    drawCurveDot();
  }).observe($('svg'));
}
