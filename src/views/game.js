// Écran d'une partie : échiquier, avis sur chaque coup, raison de la défaite, essai de coups.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawChances } from '../bar.js';
import { arrowLegend, drawBoard } from '../board.js';
import { chancesFor, fromUci, playLine, plies, positionsOf, review, START_FEN } from '../chess/analysis.js';
import { loadBook, openingAt } from '../chess/book.js';
import { analyse } from '../chess/engine.js';
import { describeMove, ideaOf, summarize } from '../chess/lines.js';
import { saveAnalysis } from '../data/collection.js';
import { $, dockButton, esc, moveChip, OUTCOME, plural } from '../dom.js';
import { react, reactToGrade } from '../fun.js';
import { percent, t } from '../i18n.js';
import { drawSteps, initSteps, stepTo } from '../steps.js';
import { createMoveInput } from '../moveInput.js';
import { radarHtml, radarOf } from '../radar.js';
import { analyses } from '../state.js';
import {
  betterText,
  changeText,
  drawExploration,
  drawTools,
  explorationPanel,
  moveIn,
  openExploration,
  openFromPanel,
  ownIn,
  pauseOnTouch,
  playIn,
  registerTrial,
  runTool,
  stepsIn,
  storyHtml,
  togglePlayIn,
  told,
  turnIn,
} from './explorer.js';
import { startTraining } from './play.js';
import { CHARACTERS } from '../chess/characters.js';
import { seatHtml } from './seats.js';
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

const STORY = 6; // coups racontés dans une explication : au-delà, on les voit sur l'échiquier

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
    if (!view?.report) return null;
    if (view.exploration) return turnIn(view.exploration);
    return shownFen().split(' ')[1];
  },
  own: () => (view?.exploration ? ownIn(view.exploration) : null),
  onWait: () => view.exploration.takeHand(),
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

/** Le coup de la partie et ce qui le punit, à comparer avec les essais. */
function playedLine(move) {
  const evaluation = view.evs[move.i + 1];
  return { ucis: [move.uci, ...evaluation.pv], by: 'past', evaluation };
}

/**
 * Déroule toute seule la suite du moteur. Toucher l'échiquier l'arrête, pour jouer autre chose.
 * @param {number} [at] coup touché dans l'explication : la suite s'y ouvre, sans se dérouler
 */
function showLine({ title, fen, evaluation, others }, at = 0) {
  explore(fen, { title, evaluation, others, computer: 'wb' });
  if (at) view.exploration.goTo(at);
  else view.exploration.playLine();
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
    $('verdict').innerHTML = explorationPanel(view.exploration, draw);
    drawTools($('tools'), view.exploration, { act: 'quit', text: t`Revenir à la partie` });
  } else if (view.mode === 'errors') {
    const move = currentMove();
    const radar = radarOf(move.before, view.game.side, arrowsFor(move));
    drawBoard({ fen: move.before, last: view.moves[move.i - 1], arrows: radar.arrows, flip });
    drawErrorPanel(move, radar);
  } else {
    const move = currentMove();
    const bad = move?.kind === 'mistake' || move?.kind === 'blunder';
    const radar = radarOf(shownFen(), view.game.side, arrowsFor(move));
    drawBoard({ fen: shownFen(), last: move, bad, arrows: radar.arrows, grade: move?.kind, flip });
    drawMovePanel(move, radar);
  }
  input.decorate();
  if (!view.exploration) drawEvaluationBar();
  drawCurveDot();
  for (const button of $('moves').querySelectorAll('button')) {
    button.setAttribute('aria-current', +button.dataset.i === view.ply);
  }
  drawMode();
}

/** Une partie finie avant le mat peut se continuer avec le moteur. */
const canContinue = () => Boolean(view.report) && !new Chess(shownFen()).isGameOver();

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
    exploration
      ? stepsIn(exploration)
      : { noBack: !at.index, noForward: isAtEnd, noLast: isAtEnd, canPlay: !isAtEnd || canContinue() },
  );
  const [before, after] = $('jumps').children;
  before.disabled = !errorAt(-1);
  after.disabled = !errorAt(1);
  $('jumps').hidden = before.disabled && after.disabled; // aucune faute, ou une seule qu'on regarde déjà
}

/** Boutons sous l'échiquier, au-dessus de l'explication. Le premier est mis en avant. */
function drawActions(names) {
  $('acts').innerHTML = Object.entries(names)
    .map(([act, name], i) => dockButton(act, name, i ? '' : 'main'))
    .join('');
}

/** Ce qui arrive après une faute : la sienne se paie, celle de l'adversaire se prend. */
const punishText = (move) => (move.mine ? t`Ce que je risque` : t`Comment en profiter`);

/** Une faute : ce qui a été joué, pourquoi c'est mauvais, et le bon coup en vert. */
function drawErrorPanel(move, radar) {
  drawActions({
    best: t`Voir le bon coup`,
    punish: punishText(move),
    explore: t`Essayer mes coups`,
    train: t`Jouer contre l'ordi`,
  });
  const { errors } = view.report;
  const { text, color } = KIND[move.kind];
  const best = arrowsFor(move).find(({ role }) => role === 'best');
  $('verdict').innerHTML = `
    ${radarHtml(radar, draw)}
    <h2>${esc(moveLabel(move))} <span class="${color}">${text}</span></h2>
    <p>${esc(move.blame)}</p>
    ${best ? `<p><strong>${t`Il fallait jouer ${esc(spoken(sanOf(move.before, best)))}.`}</strong></p>` : ''}
    ${arrowLegend(radar.arrows)}
    <small>${t`Erreur ${errors.indexOf(move) + 1} sur ${errors.length}`}</small>
    ${changeHtml(move)}
    ${storiesHtml(move)}`;
}

/** Ce que le coup change aux chances de l'utilisateur. */
function changeHtml(move) {
  const [before, after] = [move.i, move.i + 1].map((ply) =>
    Math.round(chancesFor(view.evs[ply], view.game.side)),
  );
  return `<p>${changeText(before, after)}</p>`;
}

/** Après un coup faible : le bon chemin, puis ce que le coup joué a permis, expliqués coup par coup. */
function storiesHtml(move) {
  const { i, before, after, mine } = move;
  const { side } = view.game;
  const [good, bad] = [view.evs[i], view.evs[i + 1]];
  const paths = [
    [
      'best',
      t`Ce qu'il fallait jouer`,
      before,
      good,
      summarize(before, good, side),
      replay(view.moves[i - 1]),
    ],
    [
      'punish',
      mine ? t`Ce qui arrive après ton coup` : t`Ce qui arrive après son coup`,
      after,
      bad,
      ideaOf(after, bad, side),
      replay(move),
    ],
  ];
  return paths
    .filter(([, , , evaluation]) => evaluation.pv.length)
    .map(
      ([name, title, fen, { pv }, idea, previous]) => `
        <h3>${title}</h3>
        ${idea ? `<p>${esc(idea)}</p>` : ''}
        ${storyHtml(name, playLine(fen, pv, STORY), side, previous)}`,
    )
    .join('');
}

const sanOf = (fen, { from, to, promotion }) => new Chess(fen).move({ from, to, promotion }).san;

function drawPlayers() {
  const { game, moves, ply } = view;
  const clockOf = (color) => {
    return moves.slice(0, ply).findLast((move) => move.color === color)?.clock;
  };
  const seat = (color) => {
    const [name, rating] = color === 'w' ? [game.white, game.wr] : [game.black, game.br];
    const isComputer = !game.url && name === game.opp && game.id.startsWith('ordi-');
    return seatHtml({
      color,
      name,
      rating,
      isComputer,
      face: isComputer ? CHARACTERS[game.rival]?.face : '',
      start: fenAt(0),
      fen: shownFen(),
      seconds: clockOf(color),
    });
  };
  $('rival').innerHTML = seat(game.side === 'w' ? 'b' : 'w');
  $('self').innerHTML = seat(game.side);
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

/** Les coups gardés d'une partie sont allégés : celui de chess.js, avec la pièce prise, pour le décrire. */
const replay = (move) => move && playLine(move.before, [move.uci])[0];

/** Avis sur le coup de la partie. */
/** En revoyant la partie, ce sont les vrais coups : à ne pas confondre avec l'ordinateur qui joue. */
const playedTag = (move) => (move ? `<span class="tag">${t`Coup joué dans la partie`}</span>` : '');

function drawMovePanel(move, radar) {
  const before = view.report && move && view.evs[move.i];
  const isBest = before?.best === move?.uci;
  const names = {
    explore: view.report && t`Essayer mes coups`,
    best: before?.pv.length && !isBest && t`Voir le bon coup`,
    punish: before && move.text && view.evs[move.i + 1].pv.length && punishText(move),
    train: before && move.text && move.mine && t`Jouer contre l'ordi`,
  };
  // Un coup faible s'explique d'abord ; ailleurs, l'essai suffit : on y joue, ou l'ordinateur déroule la suite.
  const order = move?.text ? ['best', 'punish', 'explore', 'train'] : ['explore', 'best'];
  drawActions(Object.fromEntries(order.filter((act) => names[act]).map((act) => [act, names[act]])));
  if (!view.report) {
    $('verdict').innerHTML =
      `${radarHtml(radar, draw)}${playedTag(move)}${openingNote(move)}<h2>${move ? esc(moveLabel(move)) : t`Position de départ`}</h2>`;
    return;
  }
  if (!move) {
    $('verdict').innerHTML = `<h2>${t`Position de départ`}</h2>`;
    return;
  }
  const { text, color } = KIND[move.kind];
  const comment = move.text || (isBest ? t`C'est le coup choisi par le moteur.` : t`Rien à redire.`);
  const { pv } = view.evs[move.i + 1];
  const deed = told(describeMove(replay(move), replay(view.moves[move.i - 1])), false, move.mine);
  // Un coup faible se comprend avec ses deux suites. Sinon, dire ce qu'il fait et ce qui peut venir après.
  const details = move.text
    ? storiesHtml(move)
    : `
      ${isBest ? '' : `<p>${esc(betterText({ ...move, best: before.best }))}</p>`}
      ${pv.length ? `<h3>${t`La suite prévue par le moteur`}</h3>${storyHtml('punish', playLine(move.after, pv, STORY), view.game.side, replay(move))}` : ''}`;
  $('verdict').innerHTML = `
    ${radarHtml(radar, draw)}
    ${playedTag(move)}
    <h2>${esc(moveLabel(move))} <span class="${color}">${text}</span></h2>
    <p>${esc(comment)} ${esc(deed)}</p>
    ${openingNote(move)}
    ${arrowLegend(radar.arrows)}
    ${changeHtml(move)}
    ${details}`;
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
    if (move?.text && move.mine) explore(move.before, { others: [playedLine(move)] });
    else explore(shownFen());
    draw();
    view.exploration.reply();
  },
  best: (at) => {
    const move = currentMove();
    const [fen, evaluation] = [move.before, view.evs[move.i]];
    showLine({ title: t`Le meilleur coup`, fen, evaluation, others: [playedLine(move)] }, at);
  },
  punish: (at) => {
    const move = currentMove();
    const title = !move.text ? t`La suite` : move.mine ? t`Comment il te punit` : t`Comment en profiter`;
    showLine({ title, fen: move.after, evaluation: view.evs[move.i + 1] }, at);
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
  registerTrial($('tools'), () => ACTIONS.quit());
  $('verdict').onclick = ({ target }) => {
    if (view.exploration) return openFromPanel(view.exploration, target);
    const { story, at } = target.closest('[data-story]')?.dataset || {};
    if (story) ACTIONS[story](+at);
  };
  $('acts').onclick = ({ target }) => ACTIONS[target.closest('button')?.dataset.act]?.();
  $('tools').onclick = (event) => {
    const { act } = event.target.closest('button')?.dataset || {};
    if (!act) return;
    input.reset();
    if (act === 'quit') ACTIONS.quit();
    else runTool(view.exploration, act);
  };
  pauseOnTouch($('board'), () => view?.exploration);
  initSteps($('steps'), navigate, () => {
    input.reset();
    if (!view.exploration) {
      const { index, count } = place();
      if (index < count || !canContinue()) return false;
      explore(shownFen()); // au bout de la partie, l'ordinateur montre la suite
      view.exploration.demonstrate();
      return true;
    }
    return togglePlayIn(view.exploration);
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
