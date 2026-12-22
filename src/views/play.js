// Écran « Jouer » : partie contre l'ordinateur, libre, depuis une ouverture ou depuis une position.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawBoard } from '../board.js';
import { fromUci, START_FEN } from '../chess/analysis.js';
import { search } from '../chess/engine.js';
import { hintMove, LEVELS, opponentMove } from '../chess/opponent.js';
import { USERNAME } from '../config.js';
import { saveTrainingGame } from '../data/collection.js';
import { recordReview } from '../data/progress.js';
import { storage } from '../data/storage.js';
import { $, moveChip, gameRows, openRow, pressOnly } from '../dom.js';
import { createMoveInput } from '../moveInput.js';
import { byDate, state, trainingGames } from '../state.js';
import { spoken } from '../chess/words.js';

const HOLDABLE = 250; // centièmes de pion : au-delà, la défense a échoué
const MIN_THINKING = 450; // ms, pour que la réponse ne paraisse pas instantanée

/**
 * Partie en cours, ou null :
 *   chess, start (FEN de départ), side (camp de l'utilisateur), level, name
 *   book      coups de l'ouverture suivie, en SAN, ou null
 *   result    { outcome, reason } une fois finie
 *   exercise  { id, target: 'win'|'draw', hold } pour un exercice : objectif à atteindre, ou null
 *   saved     partie enregistrée, prête à être analysée
 */
let table = null;
let level = 1;
let token = 0; // change à chaque action : une réponse du moteur devenue inutile est ignorée
let note = '';
let arrow = null;

const isMyTurn = () => table && !table.result && table.chess.turn() === table.side;

// ---------- Début, reprise, sauvegarde ----------

function createTable({
  fen = START_FEN,
  side,
  level: chosen,
  book = null,
  name = '',
  exercise = null,
  ucis = [],
}) {
  const chess = new Chess(fen);
  for (const uci of ucis) chess.move(fromUci(uci));
  return { chess, start: fen, side, level: chosen, book, name, exercise, result: null, saved: null };
}

/** Commence une partie et ouvre l'écran de jeu. Le dernier niveau choisi sert par défaut. */
export function startTraining(options) {
  stopBackground();
  if (options.level == null || !options.exercise) {
    level = options.level ?? level;
    storage.set('niveau', level);
  }
  table = createTable({ ...options, level: options.level ?? level });
  clearHints();
  save();
  // Depuis une leçon ou une partie, le bouton retour doit y ramener.
  location.hash = options.fen || options.book ? 'jouer-position' : 'jouer';
  show();
  opponentTurn();
}

/** Affiche l'écran, en reprenant la partie laissée en cours s'il y en a une. */
export async function openPlay() {
  drawHistory();
  if (!table) {
    const stored = await storage.get('jeu');
    if (stored && !table) {
      try {
        table = createTable(stored);
        opponentTurn();
      } catch {
        table = null; // sauvegarde illisible : on repart de l'écran de réglage
      }
    }
  }
  show();
}

function save() {
  const { chess, start, side, level: current, book, name, exercise, result } = table || {};
  const ongoing = table && !result;
  storage.set(
    'jeu',
    ongoing
      ? {
          fen: start,
          side,
          level: current,
          book,
          name,
          exercise,
          ucis: chess.history({ verbose: true }).map((m) => m.lan),
        }
      : null,
  );
}

function clearHints() {
  token++;
  note = '';
  arrow = null;
  input.reset();
}

// ---------- Déroulement ----------

/** Coup prévu par l'ouverture suivie, tant que la partie ne s'en est pas écartée. */
function bookMove() {
  const { book, chess } = table;
  const history = chess.history();
  const follows = book && history.every((san, i) => san === book[i]);
  return follows ? book[history.length] : undefined;
}

async function opponentTurn() {
  if (checkEnd() || isMyTurn()) return;
  const my = ++token;
  const { chess } = table;
  draw();
  try {
    const pause = new Promise((resolve) => setTimeout(resolve, MIN_THINKING));
    const move = bookMove() || fromUci(await opponentMove(chess.fen(), LEVELS[table.level]));
    await pause;
    if (my !== token) return;
    chess.move(move);
    save();
    if (!checkEnd()) draw();
  } catch (error) {
    if (my !== token) return;
    note = `L'ordinateur ne répond pas (${error.message}).`;
    draw();
  }
}

function playMove(move) {
  const expected = bookMove();
  const { san } = table.chess.move(move);
  clearHints();
  if (expected && san !== expected) {
    note = `Dans l'ouverture conseillée, le coup est ${spoken(expected)}. Tu peux annuler, ou continuer librement.`;
  } else if (expected && !bookMove()) {
    note = 'Ouverture terminée. À toi de jouer la suite !';
  }
  save();
  draw();
  checkHold();
  opponentTurn();
}

/** Exercice de défense : la nulle est acquise quand la position tient assez longtemps. */
async function checkHold() {
  const { exercise, chess, side, start } = table;
  if (!exercise?.hold) return;
  const played = chess.moveNumber() - +start.split(' ')[5];
  if (played < exercise.hold) return;
  const current = table;
  const fen = chess.fen();
  const [best] = await search(fen, { depth: 14, movetime: 900, lines: 1 }).catch(() => []);
  if (!best || table !== current || current.result) return;
  const isMyMove = fen.split(' ')[1] === side;
  const score = best.mate == null ? best.cp : best.mate * 1000;
  if ((isMyMove ? score : -score) > -HOLDABLE) finish('draw', 'position tenue');
}

function undo() {
  const { chess, side } = table;
  clearHints();
  table.result = table.saved = null;
  if (chess.turn() === side) chess.undo(); // la réponse de l'ordinateur
  chess.undo();
  save();
  draw();
  opponentTurn();
}

async function showHint() {
  const my = token;
  const { chess } = table;
  const expected = bookMove();
  $('pHint').disabled = true;
  try {
    const move = expected ? new Chess(chess.fen()).move(expected) : fromUci(await hintMove(chess.fen()));
    if (my !== token) return;
    arrow = { from: move.from, to: move.to };
  } catch {
    note = "L'indice n'a pas pu être calculé.";
  }
  draw();
}

// ---------- Fin de partie ----------

function drawReason(chess) {
  if (chess.isStalemate()) return 'pat';
  if (chess.isThreefoldRepetition()) return 'répétition';
  if (chess.isInsufficientMaterial()) return 'matériel insuffisant';
  return 'règle des 50 coups';
}

function checkEnd() {
  const { chess, side, result } = table;
  if (result) return true;
  if (chess.isCheckmate()) finish(chess.turn() === side ? 'loss' : 'win', 'mat');
  else if (chess.isGameOver()) finish('draw', drawReason(chess));
  return Boolean(table.result);
}

function finish(outcome, reason) {
  clearHints();
  table.result = { outcome, reason };
  if (table.chess.history().length > 1) table.saved = toGame(outcome, reason);
  if (table.saved) saveTrainingGame(table.saved);
  const { exercise } = table;
  if (exercise) {
    const isReached = outcome === 'win' || (exercise.target === 'draw' && outcome === 'draw');
    recordReview(exercise.id, isReached);
    note = isReached
      ? 'Objectif atteint, bravo !'
      : 'Pas encore. Rejoue la même position : c’est en recommençant que ça rentre.';
  }
  save();
  draw();
}

/** Donne à la partie la même forme qu'une partie chess.com, pour l'analyser avec le même écran. */
function toGame(outcome, reason) {
  const { chess, side, name } = table;
  const computer = `Ordinateur (${LEVELS[table.level].name.toLowerCase()})`;
  const [white, black] = side === 'w' ? [USERNAME, computer] : [computer, USERNAME];
  const whiteWins = (outcome === 'win') === (side === 'w');
  chess.setHeader('White', white);
  chess.setHeader('Black', black);
  chess.setHeader('Result', outcome === 'draw' ? '1/2-1/2' : whiteWins ? '1-0' : '0-1');
  return {
    id: `ordi-${Date.now()}`,
    pgn: chess.pgn(),
    url: '',
    end: Date.now(),
    side,
    outcome,
    reason,
    opening: name || 'Partie libre',
    tc: 'Entraînement',
    inc: 0,
    white,
    black,
    wr: '',
    br: '',
    opp: computer,
    oppElo: '',
    me: USERNAME,
  };
}

// ---------- Affichage ----------

const input = createMoveInput($('pBoard'), {
  position: () => table.chess,
  side: () => (isMyTurn() ? table.side : null),
  onMove: playMove,
  redraw: () => draw(),
});

function show() {
  $('setup').hidden = Boolean(table);
  $('table').hidden = !table;
  if (!table) drawHistory();
  draw();
}

function statusText() {
  const { result, chess } = table;
  if (result) {
    const titles = { win: 'Gagné', loss: 'Perdu', draw: 'Partie nulle' };
    return `${titles[result.outcome]} : ${result.reason}.`;
  }
  if (!isMyTurn()) return "L'ordinateur réfléchit…";
  return chess.isCheck() ? 'Échec ! À toi de jouer.' : 'À toi de jouer.';
}

function draw() {
  if (!table || state.view !== 'play') return;
  const { chess, side, name, result, saved } = table;
  const history = chess.history({ verbose: true });
  drawBoard({ element: $('pBoard'), fen: chess.fen(), last: history.at(-1), arrow, flip: side === 'b' });
  input.decorate();

  $('pState').textContent = statusText();
  $('pNote').textContent = note;
  $('pNote').hidden = !note;
  $('pInfo').textContent = [LEVELS[table.level].name, name].filter(Boolean).join(', ');
  $('pMoves').innerHTML = history
    .map((move, i) => {
      const number = move.before.split(' ')[5];
      const prefix = move.color === 'w' ? `${number}. ` : i ? '' : `${number}… `;
      return prefix + moveChip(move);
    })
    .join(' ');
  $('pUndo').disabled = !history.some((move) => move.color === side);
  $('pHint').disabled = !isMyTurn();
  $('pResign').hidden = Boolean(result);
  $('pReview').hidden = !saved;
  $('pAgain').hidden = !result || !table.exercise;
}

function drawHistory() {
  const list = [...trainingGames.values()].sort(byDate).slice(0, 30);
  $('oTitle').hidden = !list.length;
  $('oRows').innerHTML = gameRows(list);
}

/** Demande une confirmation : le premier toucher change le texte du bouton pendant 4 s. */
function resign() {
  const button = $('pResign');
  const reset = () => {
    delete button.dataset.sure;
    button.textContent = 'Abandonner';
  };
  if (button.dataset.sure) {
    reset();
    finish('loss', 'abandon');
    return;
  }
  button.dataset.sure = 'oui';
  button.textContent = "Confirmer l'abandon";
  setTimeout(reset, 4000);
}

export async function initPlayView() {
  $('sLevel').innerHTML = LEVELS.map(({ name }, i) => `<button data-i="${i}">${name}</button>`).join('');
  for (const id of ['sLevel', 'sSide']) {
    $(id).onclick = (event) => {
      const button = event.target.closest('button');
      if (button) pressOnly($(id), button);
    };
  }
  const chosen = (id) => +$(id).querySelector('[aria-pressed=true]').dataset.i;
  $('sGo').onclick = () => {
    const side = ['w', 'b', Math.random() < 0.5 ? 'w' : 'b'][chosen('sSide')];
    startTraining({ side, level: chosen('sLevel') });
  };
  $('oRows').onclick = openRow;
  $('pUndo').onclick = undo;
  $('pHint').onclick = showHint;
  $('pResign').onclick = resign;
  $('pAgain').onclick = () => {
    const { start, side, level: current, name, exercise } = table;
    startTraining({ fen: start, side, level: current, name, exercise });
  };
  $('pReview').onclick = () => (location.hash = `g-${table.saved.id}`);
  $('pNew').onclick = () => {
    clearHints();
    table = null;
    save();
    show();
  };

  level = (await storage.get('niveau')) ?? level;
  pressOnly($('sLevel'), $('sLevel').children[level]);
}
