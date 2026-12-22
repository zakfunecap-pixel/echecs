// Écran d'entraînement : trouver le bon coup, ou réciter une variante d'ouverture.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawBoard } from '../board.js';
import { finalEvaluation, french, fromUci, gradeMove, matesFor, moveLabel } from '../chess/analysis.js';
import { createContinuation } from '../chess/continuation.js';
import { evaluate } from '../chess/engine.js';
import { explainLine } from '../chess/lines.js';
import { OPENINGS } from '../chess/openings.js';
import { createSession } from '../chess/session.js';
import { recordReview, reviewOf } from '../data/progress.js';
import { $, esc } from '../dom.js';
import { createMoveInput } from '../moveInput.js';
import { state } from '../state.js';
import { startTraining } from './play.js';

const REPLY_DELAY = 550;
const PASS_RATE = 0.7; // part de réussites pour valider une leçon

/**
 * Séance en cours, ou null : { name, source, items, index, right, lessonId }
 * et, pour l'exercice affiché : { chess, step, clean, mode, title, text, arrow, last, isBad, guided }.
 *   mode : 'play' (à l'utilisateur), 'wait' (moteur ou réponse adverse), 'done', 'follow' (lecture de la suite), 'end'
 */
let session = null;
let token = 0; // change à chaque exercice et à chaque sortie : les réponses en retard sont ignorées

const item = () => session.items[session.index];
const pause = (delay) => new Promise((resolve) => setTimeout(resolve, delay));

/** @returns {Promise<string>} titre de l'écran, ou '' si la séance n'existe pas */
export async function openPractice(source) {
  stopBackground();
  if (session?.source === source && session.mode !== 'end') {
    draw(); // retour depuis une partie : on reprend où on en était
    return session.name;
  }
  closePractice();
  const my = token;
  $('xPanel').innerHTML = '<p>Préparation…</p>';
  $('xButtons').innerHTML = $('xBoard').innerHTML = '';
  const created = await createSession(source).catch(() => null);
  if (my !== token) return '';
  if (!created?.items.length) {
    $('xPanel').innerHTML = `
      <h2>Rien à travailler ici</h2>
      <p>Il faut d'abord des parties analysées, ou une connexion pour charger les exercices.</p>`;
    return created?.title || 'Entraînement';
  }
  session = { ...created, name: created.title, source, index: 0, right: 0 };
  startItem();
  return created.title;
}

export function closePractice() {
  token++;
  session = null;
}

// ---------- Exercice ----------

function startItem() {
  token++;
  input.reset();
  const { kind, fen } = item();
  Object.assign(session, {
    chess: new Chess(kind === 'line' ? undefined : fen),
    step: 0,
    clean: true,
    mode: 'play',
    arrow: null,
    last: null,
    isBad: false,
    follow: null,
    guided: kind === 'line' && !reviewOf(item().id).tries,
  });
  if (kind === 'line') continueLine();
  else if (kind === 'judge') askJudgement();
  else {
    session.title = 'À toi de jouer';
    session.text = item().prompt;
    draw();
    analysisOf(fen).catch(() => {}); // prend de l'avance sur la réponse
  }
}

function finishItem(title, text) {
  const { epilogue } = item();
  Object.assign(session, { mode: 'done', title, text: epilogue ? `${text} ${epilogue}` : text, arrow: null });
  if (session.clean) session.right++;
  recordReview(item().id, session.clean);
  draw();
}

function next() {
  if (session.index + 1 < session.items.length) {
    session.index++;
    startItem();
    return;
  }
  const { right, items, lessonId } = session;
  if (lessonId) recordReview(`lecon/${lessonId}`, right / items.length >= PASS_RATE);
  session.mode = 'end';
  session.title =
    right === items.length ? 'Sans faute, bravo !' : `${right} sur ${items.length} du premier coup`;
  session.text =
    right === items.length
      ? 'Ces exercices reviendront dans quelques jours, pour vérifier que tu les sais encore.'
      : 'Ceux que tu as ratés reviendront en premier la prochaine fois.';
  draw();
}

// ---------- Trouver le bon coup ----------

const evaluations = new Map();
async function analysisOf(fen) {
  if (!evaluations.has(fen)) {
    const known = finalEvaluation(fen);
    evaluations.set(fen, known ? { ...known, over: true, best: '', pv: [] } : await evaluate(fen));
  }
  return evaluations.get(fen);
}

/** Nombre de demi-coups à trouver : jusqu'au mat pour un mat, un seul sinon. */
const isMateTheme = () => item().needsMate;

async function tryPuzzleMove(move) {
  const my = token;
  const { chess } = session;
  const played = chess.move(move);
  Object.assign(session, { mode: 'wait', last: played, isBad: false, arrow: null });
  session.title = moveLabel({ ...played, n: +played.before.split(' ')[5] });
  session.text = 'Je regarde ce coup…';
  draw();

  let graded;
  try {
    const before = await analysisOf(played.before);
    const after = await analysisOf(played.after);
    graded = gradeMove(
      { ...played, uci: played.lan, n: +played.before.split(' ')[5], mine: true },
      before,
      after,
    );
    const losesMate = isMateTheme() && !matesFor(after, played.color) && !chess.isCheckmate();
    if (losesMate)
      Object.assign(graded, { kind: 'mistake', text: 'Bon coup peut-être, mais il y a un mat.' });
  } catch (error) {
    if (my !== token) return;
    chess.undo();
    Object.assign(session, { mode: 'play', text: `Le moteur ne répond pas (${error.message}). Réessaie.` });
    draw();
    return;
  }
  if (my !== token) return;

  if (graded.kind === 'best' || graded.kind === 'ok') {
    if (isMateTheme() && !chess.isGameOver()) replyToMate(my);
    else finishItem('Bien vu !', solutionText(played.before, played.san));
    return;
  }
  session.clean = false;
  session.isBad = true;
  session.title = `${session.title} : pas encore`;
  session.text =
    graded.text?.replace(/ ?Le meilleur coup était [^.]*\.| ?\S+ gagnait [^.]*\./g, '') || 'Il y a mieux.';
  session.mode = 'retry';
  draw();
}

/** Dans un mat en deux, l'adversaire joue sa meilleure défense. */
async function replyToMate(my) {
  const { chess } = session;
  const { best } = await analysisOf(chess.fen());
  await pause(REPLY_DELAY);
  if (my !== token) return;
  const reply = chess.move(fromUci(best));
  Object.assign(session, {
    mode: 'play',
    last: reply,
    title: 'Oui ! Termine maintenant.',
    text: `Réponse : ${french(reply.san)}.`,
  });
  draw();
}

/** Explication du meilleur coup et de sa suite, en rappelant le coup joué s'il est différent. */
function solutionText(fen, played = null) {
  const evaluation = evaluations.get(fen);
  if (!evaluation?.pv.length) return '';
  const { moves, notes, summary } = explainLine(fen, evaluation, item().side);
  const best = french(moves[0].san);
  const idea = `${best} ${notes[0].replace('Ton coup ', '')}`;
  const line = moves.slice(0, 6).map((move) => french(move.san));
  const follow = line.length > 1 ? `${summary} La suite : ${line.join(' ')}.` : '';
  if (!played || played === moves[0].san) return `${idea} ${follow}`;
  return `${french(played)} marche bien. Le moteur préfère ${best} : ${idea} ${follow}`;
}

function retry() {
  session.chess.undo();
  Object.assign(session, {
    mode: 'play',
    last: null,
    isBad: false,
    title: 'Essaie encore',
    text: item().prompt,
  });
  draw();
}

async function showSolution() {
  const my = token;
  const { chess } = session;
  if (session.mode === 'retry') chess.undo();
  const fen = chess.fen();
  Object.assign(session, {
    mode: 'wait',
    clean: false,
    last: null,
    isBad: false,
    title: 'La solution',
    text: 'Un instant…',
  });
  draw();
  const { best } = await analysisOf(fen).catch(() => ({}));
  if (my !== token) return;
  finishItem('La solution', best ? solutionText(fen) : "Le moteur n'a pas répondu.");
  if (best) session.arrow = fromUci(best);
  draw();
}

/** Indice : la pièce à jouer, sans la case d'arrivée. */
async function hint() {
  const my = token;
  if (item().kind === 'line') {
    session.clean = false;
    session.arrow = item().line.moves[session.step];
    draw();
    return;
  }
  const { best } = await analysisOf(session.chess.fen()).catch(() => ({}));
  if (my !== token || !best) return;
  session.clean = false;
  session.last = { from: best.slice(0, 2), to: best.slice(0, 2) };
  session.text = 'La bonne pièce est surlignée.';
  draw();
}

// ---------- Réciter une variante ----------

/** Joue les coups adverses, puis attend celui de l'utilisateur. */
async function continueLine() {
  const my = token;
  const { line, openingId } = item();
  const { side, name } = OPENINGS[openingId];
  const move = line.moves[session.step];
  if (!move) {
    if (session.guided) {
      // Première fois : on vient de la découvrir, on la refait tout de suite de mémoire.
      Object.assign(session, {
        guided: false,
        step: 0,
        clean: true,
        chess: new Chess(),
        last: null,
        isRecall: true,
      });
      session.lastNote = 'Maintenant, refais-la de mémoire.';
      continueLine();
      return;
    }
    finishItem(
      session.clean ? 'Variante réussie' : 'Variante terminée',
      `${name}, ${line.name}. ${OPENINGS[openingId].plan}`,
    );
    return;
  }
  if (move.color !== side) {
    session.mode = 'wait';
    draw();
    await pause(session.step ? REPLY_DELAY : 250);
    if (my !== token) return;
    session.last = session.chess.move(move.san);
    session.step++;
    continueLine();
    return;
  }
  session.mode = 'play';
  if (session.guided) {
    session.title = `Joue ${moveLabel(move)}`;
    session.text = move.note;
    session.arrow = move;
  } else {
    session.title = session.step ? 'Quel est le coup suivant ?' : `${line.name} : à toi`;
    session.text = session.lastNote || name;
    session.arrow = null;
  }
  draw();
}

function tryLineMove(move) {
  const { chess, step } = session;
  const expected = item().line.moves[step];
  const played = chess.move(move);
  if (played.san === expected.san) {
    session.last = played;
    session.lastNote = `${moveLabel(expected)} : ${expected.note}`;
    session.step++;
    continueLine();
    return;
  }
  chess.undo();
  session.clean = false;
  session.arrow = expected;
  session.title = `Ici, on joue ${moveLabel(expected)}`;
  session.text = `${expected.note} Tu as proposé ${french(played.san)} : ce n'est pas forcément mauvais, mais ce n'est pas cette variante.`;
  draw();
}

// ---------- Coup sûr ou gaffe ----------

const SAFE_DROP = 5; // points de chances perdus : en dessous, le coup est sûr
const BLUNDER_DROP = 15; // au-dessus, c'est une gaffe ; entre les deux, on accepte les deux réponses

function askJudgement() {
  const { move, fen } = item();
  Object.assign(session, {
    title: `Tu veux jouer ${moveLabel(move)}`,
    text: 'Avant de répondre, cherche ce que ton adversaire pourrait faire : ses échecs, ses prises, ses menaces.',
    arrow: move,
  });
  draw();
  // Le moteur prend de l'avance pendant la réflexion.
  analysisOf(fen).catch(() => {});
  analysisOf(move.after).catch(() => {});
}

async function judge(saysBlunder) {
  const my = token;
  const { move } = item();
  Object.assign(session, { mode: 'wait', text: 'Je vérifie…' });
  draw();
  let graded;
  try {
    graded = gradeMove({ ...move, mine: true }, await analysisOf(move.before), await analysisOf(move.after));
  } catch (error) {
    if (my !== token) return;
    Object.assign(session, { mode: 'play', text: `Le moteur ne répond pas (${error.message}). Réessaie.` });
    draw();
    return;
  }
  if (my !== token) return;
  const { drop, w1 } = graded;
  const isBlunder = drop >= BLUNDER_DROP;
  const isSafe = drop < SAFE_DROP;
  session.clean = saysBlunder ? !isSafe : !isBlunder;
  session.last = session.chess.move(fromUci(move.uci));
  session.isBad = isBlunder;
  const verdict = isBlunder
    ? "C'était une gaffe."
    : isSafe
      ? 'Le coup était sûr.'
      : 'Le coup était imprécis.';
  const detail = isSafe
    ? `Rien à craindre : tes chances restent à ${Math.round(w1)} %.`
    : graded.text || `Tes chances baissent de ${Math.round(drop)} points.`;
  finishItem(`${session.clean ? 'Oui !' : 'Non.'} ${verdict}`, detail);
}

// ---------- Voir la suite ----------

/** Après un exercice, déroule les meilleurs coups des deux camps, chacun avec son explication. */
function follow() {
  const fen = session.chess.fen();
  session.follow = createContinuation({
    fen,
    pv: evaluations.get(fen)?.pv,
    side: sideOf(item()),
    onChange: draw,
  });
  Object.assign(session, { mode: 'follow', arrow: null });
  session.follow.next();
}

/** Texte et position à afficher pendant la lecture de la suite. */
function followView() {
  const line = session.follow;
  const { last, busy, error, isOver } = line;
  return {
    fen: line.fen,
    last,
    arrow: line.upcoming,
    title: last ? moveLabel(last) : 'La suite',
    text: error || (busy ? 'Je cherche la suite…' : `${line.note()}${isOver ? ' La partie est finie.' : ''}`),
  };
}

// ---------- Affichage ----------

const input = createMoveInput($('xBoard'), {
  position: () => session.chess,
  side: () => (session?.mode === 'play' && item().kind !== 'judge' ? session.chess.turn() : null),
  onMove: (move) => (item().kind === 'line' ? tryLineMove(move) : tryPuzzleMove(move)),
  redraw: () => draw(),
});

const sideOf = ({ kind, openingId, side }) => (kind === 'line' ? OPENINGS[openingId].side : side);

const button = (action, text, className = '', isDisabled = false) =>
  `<button data-act="${action}" class="${className}"${isDisabled ? ' disabled' : ''}>${text}</button>`;

function buttonsFor() {
  const { mode, index, items } = session;
  const isLast = index + 1 === items.length;
  const nextButton = (className) =>
    button('next', isLast ? 'Voir mon résultat' : 'Exercice suivant', className);
  const current = item();
  if (mode === 'end') {
    return [button('again', 'Encore une série', 'main'), button('leave', 'Terminer')];
  }
  if (mode === 'done') {
    const extra = [];
    if (!session.chess.isGameOver()) extra.push(button('follow', 'Voir la suite'));
    if (current.error || current.game) extra.push(button('game', 'Voir la partie'));
    if (current.kind === 'line') extra.push(button('play', "Jouer contre l'ordinateur"));
    return [...extra, nextButton(extra.length === 2 ? 'main wide' : 'main')];
  }
  if (mode === 'follow') {
    const { busy, isOver, index: read } = session.follow;
    return [
      button('previous', 'Coup précédent', '', busy || !read),
      button('forward', 'Coup suivant', 'main', busy || isOver),
      nextButton('wide'),
    ];
  }
  if (mode === 'retry') return [button('solution', 'Voir la solution'), button('retry', 'Réessayer', 'main')];
  if (mode !== 'play' || session.guided) return [];
  if (current.kind === 'judge') return [button('safe', 'Coup sûr'), button('blunder', 'Gaffe')];
  return current.kind === 'line'
    ? [button('hint', 'Montrer le coup')]
    : [button('hint', 'Indice'), button('solution', 'Voir la solution')];
}

function draw() {
  if (!session || state.view !== 'practice') return;
  const { chess, isBad, items, index, mode } = session;
  const { fen, last, arrow, title, text } =
    mode === 'follow' ? followView() : { ...session, fen: chess.fen() };
  const done = mode === 'end' ? items.length : index + (/done|follow/.test(mode) ? 1 : 0);
  $('xProgress').firstElementChild.style.width = `${(100 * done) / items.length}%`;
  drawBoard({
    element: $('xBoard'),
    fen,
    last,
    bad: isBad,
    arrow,
    flip: sideOf(item()) === 'b',
  });
  input.decorate();
  const left = items.length - index;
  const color =
    mode === 'retry' ? 'bad' : mode === 'done' ? (session.clean ? 'good' : session.isBad ? 'bad' : '') : '';
  $('xPanel').innerHTML = `
    <small>${mode === 'end' ? 'Séance terminée' : `Exercice ${index + 1} sur ${items.length}${left === 1 ? ', le dernier' : ''}. Tu as les ${sideOf(item()) === 'w' ? 'blancs' : 'noirs'}.`}</small>
    <h2 class="${color}">${esc(title)}</h2>
    <p>${esc(text)}</p>`;
  $('xButtons').innerHTML = buttonsFor().join('');
}

/** @param {(gameId: string, ply: number) => void} openAt ouvre une partie à un demi-coup donné */
export function initPracticeView(openAt) {
  const actions = {
    next,
    retry,
    hint,
    follow,
    forward: () => session.follow.next(),
    previous: () => session.follow.previous(),
    solution: showSolution,
    again: () => openPractice(session.source),
    leave: () => $('back').click(),
    game: () => {
      const { game, ply } = item().error || item();
      openAt(game.id, ply);
    },
    safe: () => judge(false),
    blunder: () => judge(true),
    play: () => {
      const { openingId, line } = item();
      const { side, name } = OPENINGS[openingId];
      startTraining({ side, name, book: line.moves.map((move) => move.san) });
    },
  };
  $('xButtons').onclick = (event) => actions[event.target.closest('button')?.dataset.act]?.();
}
