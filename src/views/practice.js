// Écran d'entraînement : trouver le bon coup, ou réciter une variante d'ouverture.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawChances } from '../bar.js';
import { arrowLegend, drawBoard } from '../board.js';
import { fromUci, gradeMove, matesFor, playLine } from '../chess/analysis.js';
import { attackersIn, dangerArrows, describeDanger } from '../chess/dangers.js';
import { describeMove, ideaOf } from '../chess/lines.js';
import { OPENINGS } from '../chess/openings.js';
import { createSession } from '../chess/session.js';
import { forgetSession, resumeSession, saveSession } from '../data/savedSession.js';
import { isDone, recordReview, reviewOf } from '../data/progress.js';
import { addPoint, SKILL_NAME, starsHtml } from '../data/skills.js';
import { $, dockButton, esc, icon, plural } from '../dom.js';
import { react, reactToGrade } from '../fun.js';
import { drawSteps, initSteps, stepTo } from '../steps.js';
import { analysisOf, knownAnalysis } from '../chess/evaluations.js';
import { createWhy, explainTried } from '../chess/why.js';
import { explainRival, facedIn, loadRatings, weaknessOf } from '../chess/rival.js';
import { repliesSeen } from '../insights.js';
import { createMoveInput } from '../moveInput.js';
import { radarHtml, radarOf } from '../radar.js';
import { state } from '../state.js';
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
import { startTraining } from './play.js';
import { capital, spoken } from '../chess/words.js';
import { t } from '../i18n.js';

const REPLY_DELAY = 650;
const LEAD = 2; // derniers coups rejoués avant l'exercice
const LEAD_DELAY = 1200; // temps pour voir chaque coup rejoué avant l'exercice
const PASS_RATE = 0.7; // part de réussites pour valider une leçon

/**
 * Séance en cours, ou null : { name, source, items, index, right, lessonId }
 * et, pour l'exercice affiché : { chess, step, clean, mode, title, text, arrow, last, isBad, guided }.
 *   mode : 'lead' (derniers coups rejoués), 'spot' (trouver la pièce qui menace), 'play' (à l'utilisateur), 'wait' (moteur ou réponse adverse), 'done', 'end'
 */
let session = null;
let pending = ''; // source dont tous les exercices sont faits, pour « Tout refaire »
let token = 0; // change à chaque exercice et à chaque sortie : les réponses en retard sont ignorées

const item = () => session.items[session.index];
const pause = (delay) => new Promise((resolve) => setTimeout(resolve, delay));

/** @returns {Promise<string>} titre de l'écran, ou '' si la séance n'existe pas */
export async function openPractice(source, redo = false) {
  stopBackground();
  if (session?.source === source && session.mode !== 'end') {
    draw(); // retour depuis une partie : on reprend où on en était
    return session.name;
  }
  closePractice();
  const my = token;
  $('xHead').innerHTML = `<p>${t`Préparation…`}</p>`;
  $('xText').innerHTML = $('xButtons').innerHTML = $('xBoard').innerHTML = '';
  // Tant que la séance se prépare, les commandes de la précédente n'ont plus rien à faire bouger.
  $('xBar').hidden = $('xBoard').hidden = $('xSteps').hidden = $('xJumps').hidden = true;
  const resumed = redo ? null : await resumeSession(source).catch(() => null);
  const created = resumed || (await createSession(source, redo).catch(() => null));
  if (my !== token) return '';
  $('xBar').hidden = $('xBoard').hidden = $('xSteps').hidden = $('xJumps').hidden = !created?.items.length;
  if (created?.isAllDone) {
    $('xHead').innerHTML = `<h2 class="good">${t`Tout est fait, bravo !`}</h2>`;
    $('xText').innerHTML = `
      <p>${
        created.isRevision
          ? t`Tu sais ces variantes. Elles reviendront dans quelques jours, pour ne pas les oublier.`
          : t`Les exercices réussis ne reviennent plus. Ceux que tu as ratés reviendront à partir de demain.`
      }</p>`;
    $('xButtons').innerHTML =
      button('problems', t`Faire des problèmes`, 'main') + button('redo', t`Tout refaire`);
    pending = source;
    return created.title;
  }
  if (!created?.items.length) {
    $('xHead').innerHTML = `<h2>${t`Rien à travailler ici`}</h2>`;
    $('xText').innerHTML = `
      <p>${t`Il faut d'abord des parties analysées, ou une connexion pour charger les exercices.`}</p>`;
    $('xButtons').innerHTML = button('problems', t`Faire des problèmes`, 'main');
    return created?.title || t`Entraînement`;
  }
  session = { index: 0, right: 0, saved: [], ...created, name: created.title, source };
  startItem();
  return created.title;
}

export function closePractice() {
  token++;
  free.close();
  session = null;
}

// ---------- Exercice ----------

function startItem() {
  token++;
  free.close();
  if (session.isRestored) session.isRestored = false;
  else saveSession(session);
  input.reset();
  const { kind, fen, history } = item();
  Object.assign(session, {
    chess: new Chess(kind === 'line' ? undefined : fen),
    step: 0,
    clean: session.saved[session.index]?.clean ?? true, // quitter l'exercice n'efface pas une erreur
    tried: '',
    reason: '',
    lastNote: '',
    weakness: '',
    isRecall: false,
    why: null,
    seen: null, // menace trouvée
    misses: 0,
    star: 0, // étoile gagnée avec cet exercice
    mode: 'play',
    arrow: null,
    last: history?.at(-1) || null, // dernier coup adverse, surligné
    lead: null,
    back: 0,
    isBad: false,
    guided: kind === 'line' && !reviewOf(item().id).tries,
    title: t`À toi de jouer`,
    text: item().prompt || '',
  });
  if (kind === 'line') {
    const my = token;
    session.mode = 'wait';
    draw();
    loadRatings().then(() => my === token && continueLine());
    return;
  }
  analysisOf(fen).catch(() => {}); // prend de l'avance sur la réponse
  explainPlayed();
  playLead();
}

/** Cherche ce que le coup de la partie avait de mauvais, sans faire attendre l'exercice. */
async function explainPlayed() {
  const my = token;
  const { played } = item();
  if (!played) return;
  const move = { ...played, mine: true };
  try {
    const graded = gradeMove(move, await analysisOf(played.before), await analysisOf(played.after));
    if (my !== token || !graded.text) return;
    session.reason = graded;
    draw();
  } catch {
    // le moteur ne répond pas : l'exercice reste faisable sans cette phrase
  }
}

function reasonText() {
  const { reason, mode } = session;
  if (!reason || /lead|why|end/.test(mode)) return '';
  const { played } = item();
  // Le même coup vient d'être essayé : l'explication est déjà affichée.
  if (mode === 'retry' && session.tried === played.uci) return '';
  const text = mode === 'done' ? reason.blame : reason.hint;
  return `<p class="note"><strong>${t`Ton coup, ${esc(spoken(played.san))} :`}</strong> ${esc(text)}</p>`;
}

/** Ce qui appartient à l'exercice affiché, à retrouver tel quel quand on y revient. */
const KEPT = [
  'chess',
  'clean',
  'arrow',
  'last',
  'isBad',
  'guided',
  'title',
  'text',
  'tried',
  'reason',
  'seen',
];

/** Va à un exercice de la séance. Un exercice terminé se retrouve comme on l'a laissé. */
function goToItem(index) {
  const { mode, modeBefore, saved } = session;
  if (mode !== 'end') {
    const isDone = (mode === 'why' ? modeBefore : mode) === 'done';
    saved[session.index] = {
      ...saved[session.index],
      isDone,
      ...Object.fromEntries(KEPT.map((key) => [key, session[key]])),
    };
  }
  token++;
  free.close();
  input.reset();
  session.index = index;
  scrollTo(0, 0); // on a pu descendre lire l'explication du précédent
  if (saved[index]?.isDone && saved[index].chess) {
    Object.assign(session, saved[index], { mode: 'done', back: 0, why: null });
    draw();
  } else startItem();
}

/** Rejoue les derniers coups de la partie, puis laisse l'utilisateur répondre. */
async function playLead() {
  const my = token;
  const { history = [], kind } = item();
  const lead = history.slice(-LEAD);
  session.back = 0;
  input.reset();
  if (kind !== 'judge') session.text = promptOf(); // efface un indice déjà donné
  if (lead.length) {
    session.mode = 'lead';
    session.lead = { fen: lead[0].before, title: t`Les derniers coups`, text: t`Regarde bien…` };
    draw();
    await pause(LEAD_DELAY / 2);
    for (const move of lead) {
      if (my !== token || session.mode !== 'lead') return;
      const who = move.color === item().side ? t`Tu joues` : t`Ton adversaire joue`;
      session.lead = { fen: move.after, last: move, title: `${who} ${spoken(move.san)}`, text: '' };
      draw();
      await pause(LEAD_DELAY);
    }
    if (my !== token || session.mode !== 'lead') return;
  }
  begin();
}

/** Après les derniers coups rejoués : à l'utilisateur. */
function begin() {
  const { kind, history, spot } = item();
  Object.assign(session, { lead: null, last: history?.at(-1) || null });
  session.mode = spot && !session.seen ? 'spot' : 'play';
  if (session.mode === 'spot') session.title = t`Quelle pièce te menace ?`;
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
    title: last ? capital(spoken(last.san)) : t`Début de la partie`,
    text: last ? (last.color === sideOf(item()) ? t`Ton coup.` : t`Le coup de ton adversaire.`) : '',
  };
}

function skipLead() {
  token++; // arrête la lecture en cours
  begin();
}

/** Dans « Me défendre » : le coup que l'utilisateur joue d'habitude dans cette position. */
function habitText() {
  const { habit, fen } = item();
  if (!habit) return '';
  const best = knownAnalysis(fen)?.best;
  const isBest = best && new Chess(fen).move(fromUci(best)).san === habit;
  return isBest
    ? t`C'est déjà ce que tu joues d'habitude : continue.`
    : t`D'habitude, tu joues ${spoken(habit)} ici.`;
}

function finishItem(title, text) {
  Object.assign(session, {
    mode: 'done',
    back: 0,
    title,
    text: [text, habitText()].filter(Boolean).join(' '),
    arrow: null,
  });
  const { index, saved } = session;
  if (session.clean && !saved[index]?.isDone) session.right++;
  session.star = session.clean && !isDone(item().id) ? addPoint(item().skill) : 0;
  recordReview(item().id, session.clean);
  saved[index] = { ...saved[index], isDone: true, clean: session.clean, isNew: true };
  saveSession(session);
  draw();
}

/** Une étoile gagnée se fête plus fort qu'un bon coup. */
const cheer = () => react(session.star ? 'perfect' : 'good');

/** Un exercice a-t-il été fini depuis la reprise ? */
const doneNow = () => session.saved.some((entry) => entry?.isDone && entry.isNew);

const skippedItems = () => session.items.map((_, i) => i).filter((i) => !session.saved[i]?.isDone);

function next() {
  let target = session.index + 1;
  // Après une reprise, les exercices déjà faits avant la pause ne sont pas redemandés.
  while (session.saved[target]?.isDone && !session.saved[target].chess) target++;
  if (target < session.items.length) {
    goToItem(target);
    return;
  }
  goToItem(session.index); // garde l'état du dernier exercice
  token++;
  const { right, items, lessonId, isFinished } = session;
  if (lessonId && !isFinished) recordReview(`lecon/${lessonId}`, right / items.length >= PASS_RATE);
  const skipped = skippedItems().length;
  if (!skipped) forgetSession(session.source);
  session.mode = 'end';
  session.isFinished = true;
  if (right === items.length) react('perfect');
  session.title =
    right === items.length ? t`Sans faute, bravo !` : t`${right} sur ${items.length} du premier coup`;
  session.text = skipped
    ? t`Tu as passé ${skipped} exercice${plural(skipped)}.`
    : right === items.length
      ? t`Ces exercices sont faits : ils ne reviendront plus.`
      : t`Ce que tu as réussi ne reviendra plus. Ce que tu as raté reviendra un autre jour.`;
  draw();
}

// ---------- Voir la menace ----------

const MISSES = 2; // essais ratés avant que l'exercice compte comme raté

const promptOf = () =>
  session.seen
    ? `${describeDanger(session.seen).text} ${describeDanger(session.seen).advice}`
    : item().prompt || '';

/** L'utilisateur a touché une case en cherchant la pièce qui le menace. */
function trySpot(square) {
  const { spot, side, fen } = item();
  const piece = new Chess(fen).get(square);
  const seen = spot.find((danger) => attackersIn(danger).includes(square));
  if (seen) {
    react('tick');
    showThreat(seen, t`Bien vu ! Et maintenant, que joues-tu ?`);
    return;
  }
  if (piece?.color && piece.color !== side) {
    session.misses++;
    if (session.misses >= MISSES) session.clean = false;
    session.title = t`Non, pas celle-là`;
    session.text = t`Regarde les cases autour de ton roi, puis tes pièces sans défense.`;
  } else {
    session.title = t`Touche une pièce adverse`;
    session.text = promptOf();
  }
  draw();
}

/** La menace est connue, trouvée ou montrée : il reste à la parer. */
function showThreat(seen, title) {
  Object.assign(session, { mode: 'play', back: 0, seen, title, last: item().history?.at(-1) || null });
  session.text = promptOf();
  draw();
}

function giveThreat() {
  session.clean = false;
  react('help');
  showThreat(item().spot[0], t`Voilà la menace. Que joues-tu ?`);
}

/** Indice : la case ou la pièce visée. */
function hintThreat() {
  const [{ last, first, target }] = item().spot;
  const aimed = last || target?.square || first;
  session.clean = false;
  session.last = { from: aimed, to: aimed };
  session.text = t`Il vise la case surlignée. Avec quelle pièce ?`;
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
  session.text = t`Je regarde ce coup…`;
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
      Object.assign(graded, { kind: 'mistake', text: t`Bon coup peut-être, mais il y a un mat.` });
  } catch (error) {
    if (my !== token) return;
    chess.undo();
    Object.assign(session, { mode: 'play', text: t`Le moteur ne répond pas (${error.message}). Réessaie.` });
    draw();
    return;
  }
  if (my !== token) return;

  if (graded.kind === 'best' || graded.kind === 'ok') {
    if (isMateTheme() && !chess.isGameOver()) replyToMate(my);
    else {
      finishItem(t`Bien vu !`, solutionText(played.before, played.san));
      cheer();
    }
    return;
  }
  reactToGrade(graded.kind);
  session.clean = false;
  session.isBad = true;
  if (played.before === item().fen) session.tried = played.lan;
  session.title = t`${session.title} : pas encore`;
  session.text = graded.hint || t`Il y a mieux.`;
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
    title: t`Oui ! Termine maintenant.`,
    text: t`Ton adversaire répond ${spoken(reply.san)}.`,
  });
  draw();
}

/** Explication du meilleur coup et de sa suite, en rappelant le coup joué s'il est différent. */
function solutionText(fen, played = null) {
  const evaluation = knownAnalysis(fen);
  if (!evaluation?.pv.length) return '';
  const { side } = item();
  const moves = playLine(fen, evaluation.pv, 1);
  const best = spoken(moves[0].san);
  const idea = t`Ce coup ${describeMove(moves[0])}.`;
  // L'essentiel seulement : la suite se regarde sur l'échiquier.
  const outcome = evaluation.pv.length > 1 ? ideaOf(fen, evaluation, side) : '';
  if (!played || played === moves[0].san) return `${idea} ${outcome}`;
  return t`${capital(spoken(played))} marche bien. Le moteur préfère ${best}. ${idea} ${outcome}`;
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
    title: t`Essaie encore`,
    text: promptOf(),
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
    title: t`La solution`,
    text: t`Un instant…`,
  });
  draw();
  const { best } = await analysisOf(fen).catch(() => ({}));
  if (my !== token) return;
  const title = best ? t`La solution : ${spoken(new Chess(fen).move(fromUci(best)).san)}` : t`La solution`;
  finishItem(title, best ? solutionText(fen) : t`Le moteur n'a pas répondu.`);
  if (best) session.arrow = fromUci(best);
  react('help');
  draw();
}

/** Indice : la pièce à jouer, sans la case d'arrivée. */
async function hint() {
  const my = token;
  if (session.mode === 'spot') return hintThreat();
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
  session.text = t`La bonne pièce est surlignée.`;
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
      session.lastNote = t`Maintenant, refais-la de mémoire.`;
      continueLine();
      return;
    }
    finishItem(
      session.clean ? t`Variante réussie` : t`Variante terminée`,
      `${name}, ${line.name}. ${OPENINGS[openingId].plan}`,
    );
    if (session.clean) react('good');
    return;
  }
  if (move.color !== side) {
    session.mode = 'wait';
    draw();
    await pause(session.step ? REPLY_DELAY : 250);
    if (my !== token) return;
    session.last = session.chess.move(move.san);
    session.weakness = weaknessOf(session.last);
    session.step++;
    continueLine();
    return;
  }
  session.mode = 'play';
  if (session.guided) {
    session.title = t`Joue ${spoken(move.san)}`;
    session.text = [session.weakness, move.note].filter(Boolean).join(' ');
    session.arrow = move;
  } else {
    session.title = session.step ? t`Quel est le coup suivant ?` : t`${line.name} : à toi`;
    session.text = [session.weakness, session.lastNote || name].filter(Boolean).join(' ');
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
  session.title = t`Ici, on joue ${spoken(expected.san)}`;
  session.text = t`${expected.note} Tu as proposé ${spoken(played.san)} : ce n'est pas forcément mauvais, mais ce n'est pas cette variante.`;
  draw();
}

// ---------- Coup sûr ou gaffe ----------

const SAFE_DROP = 5; // points de chances perdus : en dessous, le coup est sûr
const BLUNDER_DROP = 15; // au-dessus, c'est une gaffe ; entre les deux, on accepte les deux réponses

function askJudgement() {
  const { move } = item();
  Object.assign(session, {
    title: t`Tu veux jouer ${spoken(move.san)}`,
    text: t`Que peut faire ton adversaire après : un échec, une prise, une menace ?`,
    arrow: { ...move, role: 'plan' },
  });
  draw();
  // Le moteur prend de l'avance pendant la réflexion.
  analysisOf(move.after).catch(() => {});
}

async function judge(saysBlunder) {
  const my = token;
  const { move } = item();
  Object.assign(session, { mode: 'wait', text: t`Je vérifie…` });
  draw();
  let graded;
  try {
    graded = gradeMove({ ...move, mine: true }, await analysisOf(move.before), await analysisOf(move.after));
  } catch (error) {
    if (my !== token) return;
    Object.assign(session, { mode: 'play', text: t`Le moteur ne répond pas (${error.message}). Réessaie.` });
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
    ? t`C'était une gaffe.`
    : isSafe
      ? t`Le coup était sûr.`
      : t`Le coup était imprécis.`;
  const detail = isSafe
    ? t`Rien à craindre : tes chances restent à ${Math.round(w1)} %.`
    : graded.text || t`Tes chances baissent de ${Math.round(drop)} points.`;
  finishItem(`${session.clean ? t`Oui !` : t`Non.`} ${verdict}`, detail);
  if (session.clean) cheer();
  else react('mistake');
  if (isSafe) return;
  session.arrow = await punishment(session.chess.fen());
  if (my === token && session.mode === 'done') draw();
}

// ---------- Pourquoi ce coup ? ----------

/** Position et coup dont on demande la raison. */
function whyOptions() {
  const { kind, line, move } = item();
  if (kind === 'line') {
    const rest = line.moves.slice(session.step);
    return { fen: session.chess.fen(), moves: rest.map(({ lan }) => lan), idea: rest[0].note };
  }
  if (kind === 'judge') return { fen: move.before, played: move.uci };
  return { fen: item().fen, tried: session.tried, played: item().played?.uci };
}

function openWhy() {
  const { mode } = session;
  input.reset();
  session.why = createWhy({ ...whyOptions(), analyse: analysisOf, onChange: () => session?.why && draw() });
  const backBefore = session.back;
  Object.assign(session, { mode: 'why', back: 0, backBefore, modeBefore: mode });
  draw();
}

/** « Pourquoi pas ? » : ce qui ne va pas dans le coup essayé, sans donner la solution. */
function openWhyNot() {
  input.reset();
  const move = session.chess.history({ verbose: true }).at(-1);
  session.why = createWhy({
    explain: explainTried,
    loading: t`Ton coup`,
    fen: move.before,
    tried: move.lan,
    analyse: analysisOf,
    onChange: () => session?.why && draw(),
  });
  Object.assign(session, { mode: 'why', back: 0, backBefore: 0, modeBefore: 'retry' });
  draw();
}

/** Coup de l'adversaire affiché, dans une variante ou une défense à apprendre ; null sinon. */
function shownRivalMove() {
  const { mode, back } = session;
  const { kind, id } = item();
  // Dans « Me défendre », expliquer son coup avant la réponse donnerait la solution.
  if (kind !== 'line' && !(id.startsWith('def/') && (back || mode === 'done'))) return null;
  const history = pastMoves();
  const move = history[history.length - back - 1];
  return move && move.color !== sideOf(item()) ? move : null;
}

/** « Et son coup ? » : ce que vaut le coup de l'adversaire, et ce qu'il pouvait jouer d'autre. */
async function openRival() {
  const move = shownRivalMove();
  const my = token;
  const faced = facedIn(await repliesSeen(), move);
  if (my !== token || session.mode === 'why') return;
  input.reset();
  const { mode, back } = session;
  session.why = createWhy({
    explain: explainRival,
    loading: t`Et son coup ?`,
    fen: move.after,
    last: move,
    move,
    faced,
    analyse: analysisOf,
    onChange: () => session?.why && draw(),
  });
  Object.assign(session, { mode: 'why', back: 0, backBefore: back, modeBefore: mode });
  draw();
}

/** Ferme l'explication en restant sur la position regardée, quand la suite y passe. */
function closeWhy() {
  const { why, modeBefore, backBefore, chess } = session;
  const { fen } = why.step;
  const { line } = why;
  Object.assign(session, { mode: modeBefore, back: backBefore, why: null });
  const index = line.findIndex(({ after }) => after === fen) + 1; // coups de la suite déjà vus
  const done = chess.history({ verbose: true });
  const isSameLine = done.every((move, i) => move.lan === line[i]?.lan);
  if (modeBefore === 'done' && index && isSameLine) {
    if (index <= done.length) session.back = done.length - index;
    else {
      session.back = 0;
      explore(line.slice(done.length)); // l'explication est allée plus loin que l'exercice : on y reste
    }
  }
  draw();
}

// ---------- Affichage ----------

const input = createMoveInput($('xBoard'), {
  position: () => (free.isOpen ? positionIn(free.current) : new Chess(session.shown)),
  side: () => {
    if (!session) return null;
    if (free.isOpen) return turnIn(free.current);
    return isAnswering() || canExplore() ? session.shown.split(' ')[1] : null;
  },
  own: () => (free.isOpen ? ownIn(free.current) : null),
  onWait: () => free.current.takeHand(),
  onMove: (move) => {
    if (free.isOpen) playIn(free.current, move);
    else if (!isAnswering()) playIn(explore(), move);
    else if (item().kind === 'line') tryLineMove(move);
    else tryPuzzleMove(move);
  },
  redraw: () => draw(),
});

const isAnswering = () => session.mode === 'play' && !session.back && item().kind !== 'judge';

/** Tant que la réponse est attendue, l'échiquier ne sert qu'à répondre. Ensuite, on y essaie ce qu'on veut. */
const canExplore = () => /done|retry|why/.test(session.mode);

// Échiquier libre par-dessus l'exercice : « L'exercice » le retrouve tel quel.
const free = createOverlay(
  { board: $('xBoard'), bar: $('xBar'), steps: $('xSteps'), panel: $('xText'), tools: $('xTools') },
  {
    quit: () => t`Revenir à l’exercice`,
    redraw: () => draw(),
    done: () => (isFinished() ? t`Exercice terminé` : ''),
    next: { text: () => nextText(), run: () => next() },
  },
);

/**
 * Ouvre l'échiquier libre sur la position affichée, avec les coups qui y mènent.
 * @param {object[]} [rest] coups déjà connus après l'exercice
 */
function explore(rest = []) {
  const { mode, shown } = session;
  const side = sideOf(item());
  if (mode === 'why') return free.open({ fen: shown, side });
  const past = pastMoves();
  const moves = [...past, ...rest];
  const index = moves.findLastIndex(({ after }) => after === shown) + 1;
  if (!index && moves[0]?.before !== shown) return free.open({ fen: shown, side });
  return free.open({ fen: moves[0].before, side, moves, past: past.length, index });
}

/** « Continuer la partie », depuis la fin de l'exercice. Son résultat est déjà gardé : il ne bouge plus. */
function continueGame() {
  if (session.mode === 'why') {
    Object.assign(session, { mode: 'done', back: 0, why: null });
    draw();
  }
  const isLine = item().kind === 'line';
  const exploration = explore();
  // Au bout d'une variante, le coup suivant n'est pas dans la leçon : c'est à l'utilisateur de le trouver.
  if (isLine) exploration.reply();
  else continueIn(exploration);
  draw();
}

const sideOf = ({ kind, openingId, side }) => (kind === 'line' ? OPENINGS[openingId].side : side);

const button = dockButton;

/** État de ⏮ ◀ ⏯ ▶ ⏭ à chaque étape de l'exercice. */
function stepsState() {
  const { mode, back, why } = session;
  if (mode === 'why') return { noBack: why.isFirst, noForward: why.isLast, text: why.step.text };
  if (mode === 'lead') return { noBack: true, canPlay: false };
  const isBusy = mode === 'wait';
  // Une fois la réponse connue, ▶ et ⏯ continuent avec le moteur.
  return {
    isBusy,
    noBack: isBusy || back === pastMoves().length,
    noForward: isBusy || (!back && !canFollow()),
    noLast: isBusy || !back,
    isPausePoint: mode === 'done' && !back,
  };
}

/** La réponse est connue, même si l'on en regarde l'explication. */
const isFinished = () => (session.mode === 'why' ? session.modeBefore : session.mode) === 'done';

const nextText = () =>
  session.index + 1 === session.items.length ? t`Voir mon résultat` : t`Exercice suivant`;

const canFollow = () => session.mode === 'done' && !session.chess.isGameOver();

function step(direction) {
  const { mode, why, back } = session;
  if (mode === 'why') return why.goTo(stepTo(direction, why.index, why.count));
  if (mode === 'lead') return skipLead();
  if (direction === 'next' && !back && canFollow()) return explore().next();
  const count = pastMoves().length;
  browse(count - stepTo(direction, count - back, count));
}

/** ⏯ : une fois la réponse connue, l'ordinateur joue la suite. Avant, on revoit les derniers coups. */
function togglePlay() {
  if (free.isOpen) return free.togglePlay();
  if (!session || session.back || !canFollow()) return false;
  explore().demonstrate();
  return true;
}

/** Comment revenir quand on est remonté dans les coups. */
function pastButtons() {
  if (!session.back) return [];
  return shownRivalMove()
    ? [button('now', t`Revenir à la position`), button('rival', t`Et son coup ?`)]
    : [button('now', t`Revenir à la position`, 'wide')];
}

const goButton = () => button('go', t`Continuer la partie`);

function buttonsFor() {
  const { mode, back, guided, arrow, chess } = session;
  const current = item();
  const isLine = current.kind === 'line';
  if (mode === 'end') {
    const first = skippedItems().length
      ? button('skipped', t`Faire ceux que j’ai passés`, 'main')
      : button('again', t`Encore une série`, 'main');
    return [first, button('leave', t`Terminer`)];
  }
  if (mode === 'lead') return [button('skip', t`Aller à la position`, 'wide')];
  if (mode === 'why') {
    const close = button('whyClose', t`Fermer l’explication`, 'wide');
    return isFinished() && !chess.isGameOver() ? [close, goButton()] : [close];
  }
  const past = pastButtons();
  if (back || mode === 'wait') return past;
  if (mode === 'spot') return [...past, button('hint', t`Indice`), button('threat', t`Montrer la menace`)];
  if (mode === 'done') {
    const extra = [];
    // « Coup sûr ou gaffe » juge un coup de la partie ; ailleurs, on demande à quoi sert le coup conseillé.
    if (!isLine)
      extra.push(button('why', current.kind === 'judge' ? t`Pourquoi ?` : t`À quoi sert ce coup ?`));
    if (canFollow()) extra.push(button('follow', t`Voir la suite`), goButton());
    if (current.error || current.game) extra.push(button('game', t`Revoir ma partie`));
    if (shownRivalMove()) extra.push(button('rival', t`Et son coup ?`));
    if (isLine) extra.push(button('play', t`Jouer contre l'ordinateur`));
    return [...past, ...extra, button('next', nextText(), extra.length % 2 ? 'main' : 'main wide')];
  }
  if (mode === 'retry') {
    return [
      ...past,
      button('whyNot', t`Pourquoi pas ?`),
      button('solution', t`Voir la solution`),
      button('free', t`Essayer mes coups`),
      button('retry', t`Réessayer`, 'main'),
    ];
  }
  if (current.kind === 'judge') return [...past, button('safe', t`Coup sûr`), button('blunder', t`Gaffe`)];
  if (!isLine) return [...past, button('hint', t`Indice`), button('solution', t`Voir la solution`)];
  // Dès que le coup est montré, on peut demander pourquoi.
  const rival = shownRivalMove();
  const size = rival ? '' : 'wide';
  const help =
    guided || arrow ? button('why', t`Pourquoi ce coup ?`, size) : button('hint', t`Montrer le coup`, size);
  return [...past, help, rival ? button('rival', t`Et son coup ?`) : ''];
}

function draw() {
  if (!session || state.view !== 'practice') return;
  $('xHead').hidden = $('xButtons').hidden = free.isOpen;
  drawJumps();
  if (free.isOpen) {
    free.draw();
    input.decorate();
    return;
  }
  const { chess, isBad, items, index, mode } = session;
  const { fen, last, arrow, title, text } =
    mode === 'why'
      ? session.why.step
      : {
          ...session,
          fen: chess.fen(),
          ...(mode === 'lead' && { last: null, ...session.lead }),
          ...pastView(),
        };
  session.shown = fen;
  const { played } = item();
  const arrows =
    mode === 'why'
      ? session.why.step.arrows
      : [
          // Le coup joué dans la partie reste visible tant qu'on est dans la position de départ.
          played &&
            mode !== 'lead' &&
            fen === item().fen && { ...played, role: 'bad', label: t`Ton coup dans la partie` },
          arrow,
          ...(session.seen && mode === 'play' && fen === item().fen ? dangerArrows(session.seen) : []),
        ].filter(Boolean);
  // Une fois la réponse connue, les menaces se montrent aussi ; avant, ce serait la donner.
  const radar = mode === 'done' ? radarOf(fen, sideOf(item()), arrows) : { dangers: [], arrows };
  const done =
    mode === 'end' ? items.length : index + ((mode === 'why' ? session.modeBefore : mode) === 'done' ? 1 : 0);
  $('xProgress').firstElementChild.style.width = `${(100 * done) / items.length}%`;
  drawChances($('xBar'), fen);
  drawBoard({
    element: $('xBoard'),
    fen,
    last,
    bad: isBad && mode !== 'why' && !session.back,
    arrows: radar.arrows,
    flip: sideOf(item()) === 'b',
  });
  if (mode !== 'lead') input.decorate(); // les derniers coups se rejouent : rien à toucher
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
  const won =
    mode === 'done' && session.star
      ? `<p class="note won">${starsHtml(session.star)} ${t`Nouvelle étoile : ${SKILL_NAME[item().skill]}`}</p>`
      : '';
  $('xBar').hidden = $('xBoard').hidden = $('xSteps').hidden = mode === 'end';
  $('xButtons').innerHTML = buttonsFor().join('');
  if (mode === 'end') {
    // La séance est finie : le résultat seul, sans l'échiquier du dernier exercice.
    $('xHead').innerHTML = `
      <div class="hero plain">
        <span class="badge big">${icon(session.right === items.length ? 'trophy' : 'check')}</span>
        <small>${t`Séance terminée`}</small>
        <h2>${esc(title)}</h2>
        <p>${esc(text)}</p>
      </div>`;
    $('xText').innerHTML = '';
    return;
  }
  const finished = isFinished() ? doneTag(t`Exercice terminé`) : '';
  $('xHead').innerHTML = `${finished}<h2 class="${color}">${esc(title)}</h2>${won}`;
  $('xText').innerHTML = `
    ${mode === 'done' ? '' : radarHtml(radar, draw)}
    <p>${esc(text)}</p>
    ${mode === 'done' ? radarHtml(radar, draw) : '' /* d'abord à quoi sert le coup, puis les menaces */}
    ${mode === 'done' && !session.back && chess.isGameOver() ? `<p><strong>${overText(chess)}</strong></p>` : ''}
    ${arrowLegend(radar.arrows)}
    <small>${t`Tu as les ${sideOf(item()) === 'w' ? t`blancs` : t`noirs`}.`}</small>
    ${session.isResumed && !doneNow() ? `<p class="hint">${t`Tu reprends là où tu t’étais arrêté.`}</p>` : ''}
    ${session.back ? '' : reasonText()}
    ${/spot|play|retry|done/.test(mode) && !pastMoves().length ? `<p class="hint">${t`L’exercice commence sur cette position : il n’y a pas de coup avant.`}</p>` : ''}`;
  drawSteps($('xSteps'), stepsState());
}

/** « ‹ Exercice » et « Exercice › », sous les flèches des coups. */
function drawJumps() {
  const { index, items, mode } = session;
  const [before, place, after] = $('xJumps').children;
  $('xJumps').hidden = items.length < 2;
  before.disabled = mode !== 'end' && !index;
  after.disabled = mode === 'end' || index + 1 === items.length;
  place.textContent = mode === 'end' ? t`Fini` : `${index + 1} / ${items.length}`;
}

/** @param {(gameId: string, ply: number) => void} openAt ouvre une partie à un demi-coup donné */
export function initPracticeView(openAt) {
  const actions = {
    next,
    retry,
    hint,
    threat: giveThreat,
    now: () => browse(0),
    skip: skipLead,
    follow: () => explore().demonstrate(),
    go: continueGame,
    why: openWhy,
    whyClose: closeWhy,
    rival: openRival,
    whyNot: openWhyNot,
    free: () => {
      explore();
      draw();
    },
    solution: showSolution,
    again: () => openPractice(session.source),
    skipped: () => goToItem(skippedItems()[0]),
    redo: () => openPractice(pending, true),
    problems: () => (location.hash = 'problemes'),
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
  $('xBoard').addEventListener('click', ({ target }) => {
    const square = target.closest('[data-s]')?.dataset.s;
    if (square && session?.mode === 'spot' && !session.back && !free.isOpen) trySpot(square);
  });
  initSteps(
    $('xSteps'),
    (direction) => {
      input.reset();
      if (free.isOpen) free.step(direction);
      else step(direction);
    },
    togglePlay,
  );
  $('xJumps').onclick = (event) => {
    const { jump } = event.target.closest('button')?.dataset || {};
    if (jump) goToItem(session.mode === 'end' ? session.index : session.index + +jump);
  };
  $('xButtons').onclick = (event) => actions[event.target.closest('button')?.dataset.act]?.();
}
