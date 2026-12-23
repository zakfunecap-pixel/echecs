// Écran d'une partie : échiquier, avis sur chaque coup, raison de la défaite, essai de coups.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { arrowLegend, drawBoard } from '../board.js';
import {
  chancesFor,
  formatScore,
  fromUci,
  plies,
  positionsOf,
  review,
  START_FEN,
  whiteChances,
} from '../chess/analysis.js';
import { loadBook, openingAt } from '../chess/book.js';
import { analyse } from '../chess/engine.js';
import { createExploration } from '../chess/explore.js';
import { explainLine } from '../chess/lines.js';
import { saveAnalysis } from '../data/collection.js';
import { $, esc, moveChip, moveChips, OUTCOME, plural, drawSteps, initSteps, stepTo } from '../dom.js';
import { createMoveInput } from '../moveInput.js';
import { analyses } from '../state.js';
import { startTraining } from './play.js';
import { moveLabel, spoken } from '../chess/words.js';

/** Texte et couleur de chaque note, et signe d'usage dans la liste des coups. */
const KIND = {
  best: { text: 'Très bon coup', color: 'good', mark: '' },
  ok: { text: 'Bon coup', color: 'good', mark: '' },
  inacc: { text: 'Imprécision', color: 'mid', mark: '?!' },
  mistake: { text: 'Erreur', color: 'bad', mark: '?' },
  blunder: { text: 'Gaffe', color: 'bad', mark: '??' },
};

const PLAY_DELAY = 1100; // ms entre deux coups en lecture automatique

/**
 * Partie affichée, ou null :
 *   game, moves, evs, report   données et résultat de review()
 *   ply                        demi-coup affiché (0 = départ)
 *   mode                       'moves' (coup par coup) ou 'errors' (d'une faute à l'autre, avec la solution)
 *   isPlaying                  la partie se déroule toute seule
 *   variation                  suite du moteur parcourue : { title, fen, evaluation, index } et explainLine()
 *   exploration                essai de coups en cours, voir chess/explore.js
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
  view.variation = view.exploration = view.shownStep = null;

  const isOnline = /^https:\/\/www\.chess\.com\//.test(game.url);
  $('link').hidden = !isOnline;
  if (isOnline) $('link').href = game.url;
  $('why').innerHTML = $('errs').innerHTML = '';
  $('curve').hidden = $('prog').hidden = true;
  scrollTo(0, 0);

  const evs = analyses.get(game.id)?.evs;
  if (evs?.length === moves.length + 1) showReport(evs);
  else {
    stopBackground(); // cette partie passe devant l'analyse en arrière-plan
    runAnalysis(view);
  }
  drawMoves();
  draw();
}

export function closeGame() {
  if (!view) return;
  view.closed = true;
  stopPlaying();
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
      : `${move.color === view.game.side ? 'Tu quittes' : 'Ton adversaire quitte'} ici les coups connus.`;
  return `<small>${esc(text)}</small>`;
}

async function runAnalysis(target) {
  const text = $('prog').querySelector('span');
  const fill = $('prog').querySelector('i');
  $('prog').hidden = false;
  text.textContent = 'Le moteur démarre…';
  fill.style.width = 0;

  const { fens, end } = positionsOf(target.moves);
  const onStep = (done, total) => {
    if (target.closed) return;
    text.textContent = `Analyse en cours : ${done} positions sur ${total}`;
    fill.style.width = `${(100 * done) / total}%`;
  };
  try {
    const evs = await analyse(fens, end, onStep, () => target.closed);
    if (!evs) return;
    saveAnalysis(target.game.id, { evs });
    if (target.closed) return;
    showReport(evs);
    drawMoves();
    draw();
  } catch (error) {
    if (target.closed) return;
    text.innerHTML = `L'analyse s'est arrêtée (${esc(error.message)}). <button id="retry">Réessayer</button>`;
    $('retry').onclick = () => runAnalysis(target);
  }
}

function showReport(evs) {
  const { game, moves } = view;
  const report = review(game, moves, evs);
  Object.assign(view, { evs, report });
  if (view.wantedPly != null) view.ply = view.wantedPly;
  else if (report.key) view.ply = report.key.i + 1;
  if (currentError()) view.mode = 'errors';

  const titles = {
    loss: 'Pourquoi tu as perdu',
    win: "Ce qu'il faut retenir",
    draw: 'Pourquoi ça finit en nulle',
  };
  const count = report.errors.length;
  $('prog').hidden = true;
  $('why').innerHTML = `
    <h2>${titles[game.outcome]}</h2>
    ${report.why.map((sentence) => `<p>${esc(sentence)}</p>`).join('')}
    <div class="nums">
      <div><b>${report.accuracy} %</b><span>ta précision</span></div>
      <div><b>${report.opponentAccuracy} %</b><span>la sienne</span></div>
      <div><b>${count}</b><span>erreur${plural(count)} de ta part</span></div>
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
        <h2>Tes erreurs</h2>
        <button class="main big" data-go="seance-partie-${esc(game.id)}" style="margin-bottom:12px">Refaire ces coups</button>
        ${rows.join('')}`
    : '';
  $('curve').hidden = false;
  drawCurve();
}

// ---------- Position affichée ----------

/** Faute montrée dans « Mes erreurs », ou undefined si le demi-coup affiché n'en est pas une. */
const currentError = () => view.report?.errors.find((move) => move.i + 1 === view.ply);

const currentMove = () => (view.report ? view.report.moves : view.moves)[view.ply - 1];
const fenAt = (ply) => (ply ? view.moves[ply - 1].after : view.moves[0]?.before || START_FEN);

/** Position que l'on voit : essai de coups, suite du moteur ou partie. */
function shownFen() {
  if (view.exploration) {
    const { chess, steps } = view.exploration;
    return view.shownStep === null ? chess.fen() : steps[view.shownStep].before;
  }
  if (view.variation) {
    const { moves, index, fen } = view.variation;
    return index ? moves[index - 1].after : fen;
  }
  // Dans « Mes erreurs », on voit la position où il fallait trouver mieux.
  return fenAt(view.mode === 'errors' ? view.ply - 1 : view.ply);
}

function shownEvaluation() {
  if (view.exploration) return view.exploration.evaluation(shownFen());
  if (view.variation) return view.variation.evaluation;
  return view.evs?.[view.mode === 'errors' ? view.ply - 1 : view.ply];
}

const input = createMoveInput($('board'), {
  position: () => (view.shownStep === null && view.exploration?.chess) || new Chess(shownFen()),
  side: () => {
    if (!view?.report || (view.exploration?.busy && view.shownStep === null)) return null;
    const turn = shownFen().split(' ')[1];
    // Tant que le moteur répond à notre place, on ne joue que ses propres coups.
    const waitsForReply = view.exploration?.autoReply && turn !== view.game.side;
    return waitsForReply ? null : turn;
  },
  onMove: (move) => {
    if (!view.exploration) explore(shownFen());
    // Coup joué depuis une position déjà passée : on repart de là.
    if (view.shownStep !== null) view.exploration.rewind(view.shownStep);
    view.shownStep = null;
    view.exploration.play(move);
  },
  redraw: () => draw(),
});

/** Commence un essai de coups à partir d'une position. */
function explore(fen) {
  stopPlaying();
  stopBackground();
  input.reset();
  view.variation = null;
  view.shownStep = null;
  scrollTo(0, 0);
  view.exploration = createExploration(fen, view.game.side, () => view?.exploration && draw());
}

function leaveSideLine() {
  view.exploration?.stop();
  view.exploration = view.variation = null;
  view.shownStep = null;
  input.reset();
}

function showVariation(title, fen, evaluation) {
  stopPlaying();
  leaveSideLine();
  scrollTo(0, 0);
  view.variation = { title, fen, evaluation, index: 0, ...explainLine(fen, evaluation, view.game.side) };
  draw();
}

// ---------- Dessin ----------

function draw() {
  drawPlayers();
  // Pendant une suite ou un essai, l'échiquier reste à l'écran et le reste de l'analyse s'efface.
  $('game').classList.toggle('focus', Boolean(view.exploration || view.variation));
  const flip = view.game.side === 'b';
  if (view.exploration) {
    const { steps, hint } = view.exploration;
    const isPast = view.shownStep !== null;
    const last = isPast ? steps[view.shownStep - 1] : steps.at(-1);
    const bad = last?.kind === 'mistake' || last?.kind === 'blunder';
    drawBoard({ fen: shownFen(), last, bad, arrow: isPast ? null : hint, flip });
    drawExplorationPanel();
  } else if (view.variation) {
    const { moves, index } = view.variation;
    drawBoard({ fen: shownFen(), last: moves[index - 1], arrow: moves[index], flip });
    drawVariationPanel();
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
  drawEvaluationBar();
  drawCurveDot();
  for (const button of $('moves').querySelectorAll('button')) {
    button.setAttribute('aria-current', +button.dataset.i === view.ply);
  }
  drawMode();
}

/** Choix « Coup par coup » ou « Mes erreurs », et bouton du bas qui va avec. */
function drawMode() {
  const { mode, report, isPlaying } = view;
  const count = report?.errors.length;
  for (const button of $('mode').children) {
    button.setAttribute('aria-pressed', button.dataset.mode === mode);
  }
  const errors = $('mode').querySelector('[data-mode=errors]');
  errors.disabled = !count;
  errors.textContent = !report ? 'Analyse…' : count ? `Mes erreurs (${count})` : 'Aucune erreur';
  const at = place();
  drawSteps($('steps'), { noBack: !at.index, noForward: at.index === at.count });
  const [before, play, after] = $('jumps').children;
  before.hidden = after.hidden = !report?.errors.length;
  before.disabled = !errorAt(-1);
  after.disabled = !errorAt(1);
  play.textContent = isPlaying ? 'Pause' : 'Lecture';
}

/** Une faute : ce qui a été joué, pourquoi c'est mauvais, et le bon coup en vert. */
function drawErrorPanel(move, arrows) {
  const { errors } = view.report;
  const { text, color } = KIND[move.kind];
  const best = arrows.find(({ role }) => role === 'best');
  const reason = move.text.replace(/ ?Le meilleur coup était [^.]*\./, '');
  $('verdict').innerHTML = `
    ${arrowLegend(arrows)}
    <small>Erreur ${errors.indexOf(move) + 1} sur ${errors.length}</small>
    <h2>${esc(moveLabel(move))} <span class="${color}">${text}</span></h2>
    <p>${esc(reason)}</p>
    ${best ? `<p><strong>Il fallait jouer ${esc(spoken(sanOf(move.before, best)))}.</strong></p>` : ''}
    <div class="two">
      <button data-act="best" class="main">Voir la solution</button>
      <button data-act="punish">Voir la punition</button>
      <button data-act="explore">Essayer moi-même</button>
      <button data-act="train">Rejouer contre l'ordi</button>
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

function drawEvaluationBar() {
  const evaluation = shownEvaluation();
  const bar = $('bar');
  bar.hidden = !view.report;
  if (!evaluation) return; // le moteur réfléchit : on garde la valeur précédente
  const white = whiteChances(evaluation);
  bar.firstElementChild.style.width = `${white}%`;
  bar.lastElementChild.textContent = formatScore(evaluation);
  bar.className = white > 50 ? 'w' : '';
}

/** Sur une faute : le coup joué en rouge, et celui qu'il fallait jouer en vert. */
function arrowsFor(move) {
  const best = move?.text && view.evs[move.i].best;
  if (!best || best === move.uci) return [];
  return [
    { ...move, role: 'bad', label: move.mine ? 'Ton coup' : 'Son coup' },
    { ...fromUci(best), role: 'best' },
  ];
}

/** Avis sur le coup de la partie. */
function drawMovePanel(move, arrows) {
  if (!view.report) {
    $('verdict').innerHTML =
      `${openingNote(move)}<h2>${move ? esc(moveLabel(move)) : 'Position de départ'}</h2>`;
    return;
  }
  const tryButton = '<button data-act="explore" class="wide main">Essayer mes propres coups</button>';
  if (!move) {
    $('verdict').innerHTML = `<h2>Position de départ</h2><div class="two">${tryButton}</div>`;
    return;
  }
  const before = view.evs[move.i];
  const after = view.evs[move.i + 1];
  const { text, color } = KIND[move.kind];
  const isBest = before.best === move.uci;
  const comment = move.text || (isBest ? "C'est le coup choisi par le moteur." : 'Rien à redire.');
  const buttons = [tryButton];
  if (!isBest && before.pv.length) {
    buttons.push('<button data-act="best">Le meilleur coup et sa suite</button>');
  }
  if (after.pv.length) {
    buttons.push(`<button data-act="punish">${move.text ? 'La punition' : 'La suite'} expliquée</button>`);
  }
  if (move.text && move.mine) {
    buttons.push(
      '<button data-act="train" class="wide">Rejouer cette position contre l\'ordinateur</button>',
    );
  }
  $('verdict').innerHTML = `
    ${arrowLegend(arrows)}
    ${openingNote(move)}
    <h2>${esc(moveLabel(move))} <span class="${color}">${text}</span></h2>
    <p>${esc(comment)}</p>
    <div class="two">${buttons.join('')}</div>`;
}

/** Suite conseillée par le moteur, coup par coup. */
function drawVariationPanel() {
  const { title, moves, notes, summary, index } = view.variation;
  const rows = moves.map(
    (move, i) => `
      <button data-line="${i + 1}" aria-current="${i === index - 1}">
        <strong>${esc(moveLabel(move))}</strong> ${esc(notes[i])}
      </button>`,
  );
  $('verdict').innerHTML = `
    <h2>${title}</h2>
    <p>${esc(index ? `${moveLabel(moves[index - 1])} : ${notes[index - 1]}` : summary)}</p>
    <div class="two">
      <button data-act="explore">Continuer moi-même</button>
      <button data-act="quit">Revenir à la partie</button>
    </div>
    <h3>Toute la suite</h3>
    ${index ? `<p>${esc(summary)}</p>` : ''}
    <div class="steps">${rows.join('')}</div>`;
}

/** Essai de coups : note du dernier coup de l'utilisateur, puis réponse du moteur. */
function drawExplorationPanel() {
  const { chess, steps, busy, autoReply, error, side, hint } = view.exploration;
  const mine = steps.findLast((step) => step.mine || !autoReply);
  const last = steps.at(-1);
  let title = 'À toi de jouer';
  let body = "Touche une pièce, puis sa case d'arrivée. Je te dis si le coup est bon.";
  if (mine?.kind) {
    const { text, color } = KIND[mine.kind];
    title = `${esc(moveLabel(mine))} <span class="${color}">${text}</span>`;
    const change = `Tes chances passent de ${chance(mine, 'w0')} % à ${chance(mine, 'w1')} %.`;
    const praise = mine.uci === mine.best ? "C'est le meilleur coup. " : '';
    body = esc(mine.text || praise + change);
  } else if (mine) {
    title = esc(moveLabel(mine));
    body = 'Je regarde ce coup…';
  }
  let status = '';
  if (error) status = esc(error);
  else if (chess.isCheckmate()) status = chess.turn() === side ? 'Tu es mat.' : 'Échec et mat, bravo !';
  else if (chess.isGameOver()) status = 'Partie nulle.';
  else if (last && !last.mine && autoReply) status = `L'ordinateur répond ${esc(spoken(last.san))}. À toi.`;
  else if (!busy && chess.turn() !== side && autoReply) status = "L'ordinateur répond…";

  // Meilleur coup demandé : on montre aussi la suite et l'idée.
  let advice = '';
  if (hint) {
    const { moves, notes, summary } = explainLine(chess.fen(), view.exploration.evaluation(), side);
    title = `Le meilleur coup : ${esc(spoken(moves[0].san))}`;
    body = `${esc(notes[0])} ${esc(summary)}`;
    advice = `<p class="line">La suite : ${moveChips(moves)}</p>`;
    status = '';
  }

  const line = steps.map((step) => {
    const mark = step.kind ? KIND[step.kind].mark : '';
    return moveChip(step) + (mark ? `<span class="${KIND[step.kind].color}">${mark}</span>` : '');
  });
  $('verdict').innerHTML = `
    <h2>${title}</h2>
    <p>${body}</p>
    ${status ? `<p><strong>${status}</strong></p>` : ''}
    ${advice}
    ${line.length ? `<p class="line">Tes coups : <span class="line-moves">${line.join('')}</span></p>` : ''}
    <div class="two">
      <button data-act="undo" ${steps.length ? '' : 'disabled'}>Reprendre</button>
      <button data-act="hint" ${busy || chess.isGameOver() ? 'disabled' : ''}>Meilleur coup</button>
      <button data-act="auto" aria-pressed="${autoReply}">${autoReply ? "L'ordi répond" : 'Je joue les deux'}</button>
      <button data-act="quit">Revenir à la partie</button>
    </div>`;
}

/** Chances de l'utilisateur avant ('w0') ou après ('w1') un coup, quel que soit le camp qui joue. */
const chance = (step, when) => Math.round(step.mine ? step[when] : 100 - step[when]);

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
  stopPlaying();
  leaveSideLine();
  const { index } = place();
  view.mode = mode;
  // « Mes erreurs » revient à la dernière faute regardée ; « Coup par coup » part de l'endroit affiché.
  if (mode === 'moves') goTo(index);
  else goTo(view.lastError || (view.report.key || view.report.errors[0]).i + 1);
}

// ---------- Lecture automatique ----------

let playTimer = 0;

function stopPlaying() {
  clearInterval(playTimer);
  if (view) view.isPlaying = false;
}

function togglePlaying() {
  if (view.isPlaying) {
    stopPlaying();
    draw();
    return;
  }
  leaveSideLine();
  view.ply = place().index;
  view.mode = 'moves';
  if (view.ply === view.moves.length) view.ply = 0;
  view.isPlaying = true;
  const step = () => {
    goTo(view.ply + 1);
    if (view.ply < view.moves.length) return;
    stopPlaying();
    draw();
  };
  playTimer = setInterval(step, PLAY_DELAY);
  step();
}

function goToLineMove(index) {
  view.variation.index = Math.max(0, Math.min(view.variation.moves.length, index));
  input.reset();
  draw();
}

/** Où l'on est dans ce qui est affiché : essai de coups, suite du moteur ou partie. */
function place() {
  const { exploration, variation, shownStep, mode, ply, moves } = view;
  if (exploration) {
    const count = exploration.steps.length;
    return { index: shownStep ?? count, count };
  }
  if (variation) return { index: variation.index, count: variation.moves.length };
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
  stopPlaying();
  view.mode = 'errors';
  goTo(error.i + 1);
}

function navigate(direction) {
  if (!view) return;
  stopPlaying();
  const { index, count } = place();
  const target = stepTo(direction, index, count);
  if (view.variation) return goToLineMove(target);
  if (view.exploration) {
    input.reset();
    view.shownStep = target === count ? null : target;
    return draw();
  }
  // Depuis une faute, on continue librement : ◀ le coup d'avant, ▶ la faute jouée.
  view.mode = 'moves';
  goTo(target);
}

const ACTIONS = {
  // Sur une faute, on repart de la position d'avant : c'est là qu'il fallait trouver mieux.
  explore: () => {
    const move = currentMove();
    explore(!view.variation && move?.text && move.mine ? move.before : shownFen());
    draw();
    view.exploration.reply();
  },
  best: () => {
    const move = currentMove();
    showVariation('Le meilleur coup', move.before, view.evs[move.i]);
  },
  punish: () => {
    const move = currentMove();
    showVariation(move.text ? 'La punition' : 'La suite', move.after, view.evs[move.i + 1]);
  },
  train: () => {
    const move = currentMove();
    const name = `position du coup ${move.n} contre ${view.game.opp}`;
    startTraining({ fen: move.before, side: view.game.side, name });
  },
  undo: () => {
    view.shownStep = null;
    view.exploration.undo();
  },
  hint: () => {
    view.shownStep = null;
    view.exploration.showHint();
    draw();
  },
  auto: () => view.exploration.toggleAutoReply(),
  quit: () => goTo(view.ply),
};

export const gameTitle = (game) => `${OUTCOME[game.outcome]} contre ${game.opp}`;

const showBoard = () => scrollTo({ top: 0, behavior: 'smooth' });

export function initGameView() {
  $('verdict').onclick = (event) => {
    const button = event.target.closest('button');
    if (button?.dataset.line) goToLineMove(+button.dataset.line);
    else ACTIONS[button?.dataset.act]?.();
  };
  initSteps($('steps'), navigate);
  $('jumps').onclick = (event) => {
    const { jump } = event.target.closest('button')?.dataset || {};
    if (jump === 'play') togglePlaying();
    else if (jump) jumpToError(+jump);
  };
  $('moves').onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    stopPlaying();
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
    stopPlaying();
    view.mode = 'errors';
    goTo(+button.dataset.i);
    showBoard();
  };
  $('svg').onpointerdown = $('svg').onpointermove = (event) => {
    if (event.type === 'pointermove' && !event.buttons) return;
    stopPlaying();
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
