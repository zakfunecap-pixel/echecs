// Écran d'entraînement : trouver le bon coup, ou réciter une variante d'ouverture.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { arrowLegend, drawBoard } from '../board.js';
import { fromUci, gradeMove, matesFor } from '../chess/analysis.js';
import { createContinuation } from '../chess/continuation.js';
import { explainLine } from '../chess/lines.js';
import { OPENINGS } from '../chess/openings.js';
import { createSession } from '../chess/session.js';
import { recordReview, reviewOf } from '../data/progress.js';
import { $, esc, drawSteps, initSteps, stepTo } from '../dom.js';
import { analysisOf, knownAnalysis } from '../chess/evaluations.js';
import { createWhy } from '../chess/why.js';
import { createMoveInput } from '../moveInput.js';
import { state } from '../state.js';
import { startTraining } from './play.js';
import { capital, spoken } from '../chess/words.js';

const REPLY_DELAY = 550;
const LEAD = 2; // derniers coups rejoués avant l'exercice
const LEAD_DELAY = 900; // temps pour voir chaque coup rejoué avant l'exercice
const PASS_RATE = 0.7; // part de réussites pour valider une leçon

/**
 * Séance en cours, ou null : { name, source, items, index, right, lessonId }
 * et, pour l'exercice affiché : { chess, step, clean, mode, title, text, arrow, last, isBad, guided }.
 *   mode : 'lead' (derniers coups rejoués), 'play' (à l'utilisateur), 'wait' (moteur ou réponse adverse), 'done', 'follow' (lecture de la suite), 'end'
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
  const { kind, fen, history } = item();
  Object.assign(session, {
    chess: new Chess(kind === 'line' ? undefined : fen),
    step: 0,
    clean: true,
    mode: 'play',
    arrow: null,
    last: history?.at(-1) || null, // dernier coup adverse, surligné
    lead: null,
    back: 0,
    isBad: false,
    follow: null,
    guided: kind === 'line' && !reviewOf(item().id).tries,
    title: 'À toi de jouer',
    text: item().prompt || '',
  });
  if (kind === 'line') {
    continueLine();
    return;
  }
  analysisOf(fen).catch(() => {}); // prend de l'avance sur la réponse
  playLead();
}

/** Rejoue les derniers coups de la partie, puis laisse l'utilisateur répondre. */
async function playLead() {
  const my = token;
  const { history = [], kind } = item();
  const lead = history.slice(-LEAD);
  session.back = 0;
  input.reset();
  if (kind !== 'judge') session.text = item().prompt; // efface un indice déjà donné
  if (lead.length) {
    session.mode = 'lead';
    session.lead = { fen: lead[0].before, title: 'Les derniers coups', text: 'Regarde bien…' };
    draw();
    await pause(LEAD_DELAY / 2);
    for (const move of lead) {
      if (my !== token || session.mode !== 'lead') return;
      const who = move.color === item().side ? 'Tu joues' : 'Ton adversaire joue';
      session.lead = { fen: move.after, last: move, title: `${who} ${spoken(move.san)}`, text: '' };
      draw();
      await pause(LEAD_DELAY);
    }
    if (my !== token || session.mode !== 'lead') return;
  }
  Object.assign(session, { mode: 'play', lead: null, last: lead.at(-1) || null });
  if (kind === 'judge') askJudgement();
  else draw();
}

/** Remonte les coups de la partie qui mènent à l'exercice. 0 : la position à jouer. */
function browse(back) {
  input.reset();
  session.back = back;
  draw();
}

/** Tous les coups qui mènent à la position affichée : ceux de la partie, puis ceux de l'exercice. */
const pastMoves = () => [...(item().history || []), ...session.chess.history({ verbose: true })];

/** Position passée à montrer, ou null si l'on est sur celle de l'exercice. */
function pastView() {
  if (!session.back) return null;
  const history = pastMoves();
  const index = history.length - session.back; // coups déjà joués à cet endroit
  const last = history[index - 1];
  return {
    fen: history[index].before,
    last,
    arrow: null,
    title: last ? capital(spoken(last.san)) : 'Début de la partie',
    text: last ? (last.color === sideOf(item()) ? 'Ton coup.' : 'Le coup de ton adversaire.') : '',
  };
}

function skipLead() {
  token++; // arrête la lecture en cours
  Object.assign(session, { mode: 'play', lead: null, last: item().history.at(-1) });
  if (item().kind === 'judge') askJudgement();
  else draw();
}

/** Dans « Me défendre » : le coup que l'utilisateur joue d'habitude dans cette position. */
function habitText() {
  const { habit, fen } = item();
  if (!habit) return '';
  const best = knownAnalysis(fen)?.best;
  const isBest = best && new Chess(fen).move(fromUci(best)).san === habit;
  return isBest
    ? "C'est déjà ce que tu joues d'habitude : continue."
    : `D'habitude, tu joues ${spoken(habit)} ici.`;
}

function finishItem(title, text) {
  Object.assign(session, {
    mode: 'done',
    back: 0,
    title,
    text: [text, habitText()].filter(Boolean).join(' '),
    arrow: null,
  });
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

/** Nombre de demi-coups à trouver : jusqu'au mat pour un mat, un seul sinon. */
const isMateTheme = () => item().needsMate;

async function tryPuzzleMove(move) {
  const my = token;
  const { chess } = session;
  const played = chess.move(move);
  Object.assign(session, { mode: 'wait', last: played, isBad: false, arrow: null });
  session.title = capital(spoken(played.san));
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
  if (played.before === item().fen) session.tried = played.lan;
  session.title = `${session.title} : pas encore`;
  session.text =
    graded.text?.replace(/ ?Le meilleur coup était [^.]*\.| ?[^.]* gagnait [^.]*\./g, '') || 'Il y a mieux.';
  session.mode = 'retry';
  session.arrow = await punishment(chess.fen());
  if (my !== token) return;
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
    text: `Ton adversaire répond ${spoken(reply.san)}.`,
  });
  draw();
}

/** Explication du meilleur coup et de sa suite, en rappelant le coup joué s'il est différent. */
function solutionText(fen, played = null) {
  const evaluation = knownAnalysis(fen);
  if (!evaluation?.pv.length) return '';
  const { moves, notes, summary } = explainLine(fen, evaluation, item().side);
  const best = spoken(moves[0].san);
  const idea = notes[0].replace('Ton coup', 'Ce coup');
  // L'essentiel seulement : la suite se regarde sur l'échiquier.
  const outcome = moves.length > 1 ? summary.match(/^L'idée[^.]*\./)?.[0] || '' : '';
  if (!played || played === moves[0].san) return `${idea} ${outcome}`;
  return `${capital(spoken(played))} marche bien. Le moteur préfère ${best}. ${idea} ${outcome}`;
}

/** Flèche de la réponse adverse qui punit un mauvais coup, si le moteur la connaît déjà. */
async function punishment(fen) {
  const { best } = await analysisOf(fen).catch(() => ({}));
  return best ? { ...fromUci(best), role: 'reply' } : null;
}

function retry() {
  session.chess.undo();
  Object.assign(session, {
    mode: 'play',
    last: item().history?.at(-1) || null,
    back: 0,
    arrow: null,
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
    back: 0,
    clean: false,
    last: null,
    arrow: null,
    isBad: false,
    title: 'La solution',
    text: 'Un instant…',
  });
  draw();
  const { best } = await analysisOf(fen).catch(() => ({}));
  if (my !== token) return;
  const title = best ? `La solution : ${spoken(new Chess(fen).move(fromUci(best)).san)}` : 'La solution';
  finishItem(title, best ? solutionText(fen) : "Le moteur n'a pas répondu.");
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
  session.back = 0;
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
    session.title = `Joue ${spoken(move.san)}`;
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
    session.lastNote = `${capital(spoken(expected.san))} : ${expected.note}`;
    session.step++;
    continueLine();
    return;
  }
  chess.undo();
  session.clean = false;
  session.arrow = expected;
  session.title = `Ici, on joue ${spoken(expected.san)}`;
  session.text = `${expected.note} Tu as proposé ${spoken(played.san)} : ce n'est pas forcément mauvais, mais ce n'est pas cette variante.`;
  draw();
}

// ---------- Coup sûr ou gaffe ----------

const SAFE_DROP = 5; // points de chances perdus : en dessous, le coup est sûr
const BLUNDER_DROP = 15; // au-dessus, c'est une gaffe ; entre les deux, on accepte les deux réponses

function askJudgement() {
  const { move } = item();
  Object.assign(session, {
    title: `Tu veux jouer ${spoken(move.san)}`,
    text: 'Que peut faire ton adversaire après : un échec, une prise, une menace ?',
    arrow: { ...move, role: 'plan' },
  });
  draw();
  // Le moteur prend de l'avance pendant la réflexion.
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
  if (isSafe) return;
  session.arrow = await punishment(session.chess.fen());
  if (my === token && session.mode === 'done') draw();
}

// ---------- Voir la suite ----------

/** Après un exercice, déroule les meilleurs coups des deux camps, chacun avec son explication. */
function follow() {
  const fen = session.chess.fen();
  session.follow = createContinuation({
    fen,
    pv: knownAnalysis(fen)?.pv,
    side: sideOf(item()),
    onChange: draw,
  });
  Object.assign(session, { mode: 'follow', back: 0, arrow: null });
  session.follow.next();
}

// ---------- Pourquoi ce coup ? ----------

/** Position et coup dont on demande la raison. */
function whyOptions() {
  const { kind, line, move } = item();
  if (kind === 'line') {
    const rest = line.moves.slice(session.step);
    return { fen: session.chess.fen(), moves: rest.map(({ lan }) => lan), idea: rest[0].note };
  }
  if (kind === 'judge') return { fen: move.before, tried: move.uci };
  return { fen: item().fen, tried: session.tried || item().played?.uci || '' };
}

function openWhy() {
  const { mode } = session;
  input.reset();
  session.why = createWhy({ ...whyOptions(), analyse: analysisOf, onChange: () => session?.why && draw() });
  Object.assign(session, { mode: 'why', back: 0, modeBefore: mode });
  draw();
}

function closeWhy() {
  Object.assign(session, { mode: session.modeBefore, back: 0, why: null });
  draw();
}

/** Texte et position à afficher pendant la lecture de la suite. */
function followView() {
  const line = session.follow;
  const { last, busy, error, isOver } = line;
  return {
    fen: line.fen,
    last,
    arrow: line.upcoming && { ...line.upcoming, role: 'plan', label: 'Le coup suivant' },
    title: last ? capital(spoken(last.san)) : 'La suite',
    text: error || (busy ? 'Je cherche la suite…' : `${line.note()}${isOver ? ' La partie est finie.' : ''}`),
  };
}

// ---------- Affichage ----------

const input = createMoveInput($('xBoard'), {
  position: () => session.chess,
  side: () =>
    session?.mode === 'play' && !session.back && item().kind !== 'judge' ? session.chess.turn() : null,
  onMove: (move) => (item().kind === 'line' ? tryLineMove(move) : tryPuzzleMove(move)),
  redraw: () => draw(),
});

const sideOf = ({ kind, openingId, side }) => (kind === 'line' ? OPENINGS[openingId].side : side);

const button = (action, text, className = '', isDisabled = false) =>
  `<button data-act="${action}" class="${className}"${isDisabled ? ' disabled' : ''}>${text}</button>`;

/** État de ⏮ ◀ ▶ ⏭ à chaque étape de l'exercice. */
function stepsState() {
  const { mode, back, why } = session;
  if (mode === 'why') return { noBack: why.isFirst, noForward: why.isLast };
  if (mode === 'lead') return { noBack: true };
  const { busy, isOver, index, count } = session.follow || {};
  const isFollowing = mode === 'follow';
  const isBusy = mode === 'wait' || (isFollowing && busy);
  // Une fois la réponse connue, ▶ déroule la suite.
  const hasMore = isFollowing ? !isOver : canFollow();
  return {
    noBack: isBusy || (back === pastMoves().length && !(isFollowing && index)),
    noForward: isBusy || (!back && !hasMore),
    noLast: isBusy || (!back && !(isFollowing && index < count)),
  };
}

const canFollow = () => session.mode === 'done' && !session.chess.isGameOver();

function step(direction) {
  const { mode, why, follow: line, back } = session;
  if (mode === 'why') return why.goTo(stepTo(direction, why.index, why.count));
  if (mode === 'lead') return skipLead();
  const count = pastMoves().length;
  if (direction === 'next' && !back && canFollow()) return follow();
  if (mode !== 'follow') return browse(count - stepTo(direction, count - back, count));
  // Les coups d'avant, l'exercice et sa suite forment une seule ligne.
  if (direction === 'next' && !back) return line.next();
  const target = stepTo(direction, count - back + line.index, count + line.count);
  session.back = Math.max(0, count - target);
  line.goTo(target - count);
}

/** Dit clairement quand il n'y a rien avant, et comment revenir quand on est remonté. */
function pastButtons() {
  if (!pastMoves().length)
    return ['<p class="hint wide">L’exercice commence sur cette position : il n’y a pas de coup avant.</p>'];
  return session.back ? [button('now', 'Revenir à la position', 'wide')] : [];
}

function buttonsFor() {
  const { mode, index, items, back, guided, arrow } = session;
  const isLast = index + 1 === items.length;
  const nextButton = (className) =>
    button('next', isLast ? 'Voir mon résultat' : 'Exercice suivant', className);
  const current = item();
  const isLine = current.kind === 'line';
  if (mode === 'end') {
    return [button('again', 'Encore une série', 'main'), button('leave', 'Terminer')];
  }
  if (mode === 'lead') return [button('skip', 'Passer', 'wide')];
  if (mode === 'why') return [button('whyClose', 'Fermer l’explication', 'wide')];
  if (mode === 'follow') return [nextButton('wide')];
  const past = pastButtons();
  if (back || mode === 'wait') return past;
  if (mode === 'done') {
    const extra = [];
    if (!isLine) extra.push(button('why', 'Pourquoi ?'));
    if (canFollow()) extra.push(button('follow', 'Voir la suite'));
    if (current.error || current.game) extra.push(button('game', 'Voir la partie'));
    if (isLine) extra.push(button('play', "Jouer contre l'ordinateur"));
    return [...past, ...extra, nextButton(extra.length % 2 ? 'main' : 'main wide')];
  }
  if (mode === 'retry') {
    return [...past, button('solution', 'Voir la solution'), button('retry', 'Réessayer', 'main')];
  }
  if (current.kind === 'judge') return [...past, button('safe', 'Coup sûr'), button('blunder', 'Gaffe')];
  if (!isLine) return [...past, button('hint', 'Indice'), button('solution', 'Voir la solution')];
  // Dès que le coup est montré, on peut demander pourquoi.
  return guided || arrow
    ? [...past, button('why', 'Pourquoi ce coup ?', 'wide')]
    : [...past, button('hint', 'Montrer le coup', 'wide')];
}

function draw() {
  if (!session || state.view !== 'practice') return;
  const { chess, isBad, items, index, mode } = session;
  const { fen, last, arrow, title, text } =
    mode === 'follow'
      ? { ...followView(), ...pastView() }
      : mode === 'why'
        ? session.why.step
        : {
            ...session,
            fen: chess.fen(),
            ...(mode === 'lead' && { last: null, ...session.lead }),
            ...pastView(),
          };
  const { played } = item();
  const arrows =
    mode === 'why'
      ? session.why.step.arrows
      : [
          // Le coup joué dans la partie reste visible tant qu'on est dans la position de départ.
          played &&
            mode !== 'lead' &&
            fen === item().fen && { ...played, role: 'bad', label: 'Ton coup dans la partie' },
          arrow,
        ].filter(Boolean);
  const done =
    mode === 'end'
      ? items.length
      : index + (/done|follow/.test(mode === 'why' ? session.modeBefore : mode) ? 1 : 0);
  $('xProgress').firstElementChild.style.width = `${(100 * done) / items.length}%`;
  drawBoard({
    element: $('xBoard'),
    fen,
    last,
    bad: isBad && mode !== 'why' && !session.back,
    arrows,
    flip: sideOf(item()) === 'b',
  });
  if (!/lead|why/.test(mode) && !session.back) input.decorate(); // la position affichée n'est pas encore celle à jouer
  const left = items.length - index;
  const color = session.back
    ? ''
    : mode === 'retry'
      ? 'bad'
      : mode === 'done'
        ? session.clean
          ? 'good'
          : session.isBad
            ? 'bad'
            : ''
        : '';
  $('xPanel').innerHTML = `
    ${arrowLegend(arrows)}
    <small>${mode === 'end' ? 'Séance terminée' : `Exercice ${index + 1} sur ${items.length}${left === 1 ? ', le dernier' : ''}. Tu as les ${sideOf(item()) === 'w' ? 'blancs' : 'noirs'}.`}</small>
    <h2 class="${color}">${esc(title)}</h2>
    <p>${esc(text)}</p>`;
  $('xSteps').hidden = mode === 'end';
  drawSteps($('xSteps'), stepsState());
  $('xButtons').innerHTML = buttonsFor().join('');
}

/** @param {(gameId: string, ply: number) => void} openAt ouvre une partie à un demi-coup donné */
export function initPracticeView(openAt) {
  const actions = {
    next,
    retry,
    hint,
    now: () => browse(0),
    skip: skipLead,
    follow,
    why: openWhy,
    whyClose: closeWhy,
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
  initSteps($('xSteps'), step);
  $('xButtons').onclick = (event) => actions[event.target.closest('button')?.dataset.act]?.();
}
