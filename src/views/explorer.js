// L'échiquier libre, le même partout : jouer les deux camps, faire répondre l'ordinateur, dérouler les
// meilleurs coups, puis revenir où l'on était. Chaque écran fournit ses éléments ; la logique est dans
// chess/explore.js.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawChances } from '../bar.js';
import { arrowLegend, drawBoard } from '../board.js';
import { fromUci } from '../chess/analysis.js';
import { createExploration } from '../chess/explore.js';
import { describeMove, summarize } from '../chess/lines.js';
import { KIND, moveLabel, spoken } from '../chess/words.js';
import { esc } from '../dom.js';
import { react, reactToGrade } from '../fun.js';
import { t } from '../i18n.js';
import { drawSteps, stepTo } from '../steps.js';

let current = null; // dernier essai ouvert : un seul déroule sa suite à la fois

/** Commence un essai de coups. Paramètres : voir createExploration. */
export function openExploration(fen, side, onChange, options) {
  stopBackground();
  current?.stop();
  // Un essai remplacé par un autre ne dessine plus rien, même si le moteur lui répond en retard.
  const opened = createExploration(fen, side, () => current === opened && onChange(), options);
  current = opened;
  return opened;
}

/** Cet essai est-il encore celui de l'écran ? */
export const isCurrent = (exploration) => current === exploration;

/** Quand l'appli passe à l'arrière-plan, le moteur s'arrête aussi. */
document.addEventListener('visibilitychange', () => {
  if (document.hidden && current?.status === 'line') current.pause();
});

/** Joue un coup de l'utilisateur, et réagit à sa note. */
export async function playIn(exploration, move) {
  if (!exploration.isGraded) react('move');
  const step = await exploration.play(move);
  if (current !== exploration) return;
  if (step.isFound) react('tick');
  else if (step.mine) reactToGrade(step.kind);
}

/** Pour createMoveInput : camp qui peut jouer, ou null pendant que le moteur joue ou réfléchit. */
export const turnIn = (exploration) => (exploration.status ? null : exploration.turn);
export const positionIn = (exploration) => new Chess(exploration.fen);

/** Toucher l'échiquier pendant que la suite se déroule l'arrête : on peut jouer son coup. */
export function pauseOnTouch(board, find) {
  board.addEventListener('pointerdown', () => {
    const exploration = find();
    if (exploration?.status === 'line') exploration.pause();
  });
}

// ---------- Dessin ----------

/** Chances de l'utilisateur avant ('w0') ou après ('w1') un coup, quel que soit le camp qui joue. */
const chance = (step, when) => Math.round(step.mine ? step[when] : 100 - step[when]);

/** Ce que fait un coup de la ligne : son texte écrit d'avance, sinon sa description. */
export const noteOf = (move, previous, isNeutral = false) =>
  move.note || told(describeMove(move, previous), isNeutral, move.mine);
const told = (deed, isNeutral, isMine) =>
  isNeutral ? t`Ce coup ${deed}.` : isMine ? t`Ton coup ${deed}.` : t`Sa réponse ${deed}.`;

function endText({ fen, turn, side, isNeutral }) {
  const chess = new Chess(fen);
  if (!chess.isCheckmate())
    return chess.isGameOver() ? t`Partie nulle.` : t`La position se répète : partie nulle.`;
  if (isNeutral)
    return turn === 'w' ? t`Échec et mat : les Noirs gagnent.` : t`Échec et mat : les Blancs gagnent.`;
  return turn === side ? t`Tu es mat.` : t`Échec et mat, bravo !`;
}

/** Quand l'utilisateur joue les deux camps : quelles pièces il doit déplacer maintenant. */
function whoPlays({ turn, side, isNeutral }) {
  if (isNeutral) return turn === 'w' ? t`Aux Blancs de jouer.` : t`Aux Noirs de jouer.`;
  if (turn === side) return t`À toi de jouer.`;
  return turn === 'w' ? t`Joue pour l'adversaire : les Blancs.` : t`Joue pour l'adversaire : les Noirs.`;
}

/**
 * Avis sur le coup affiché.
 * @returns {{title: string, mark: string, color: string, text: string, note: string}} mark : « Bon coup », etc.
 */
export function describeExploration(exploration) {
  const {
    steps,
    index,
    title: name,
    status,
    error,
    isOver,
    isGraded,
    isNeutral,
    turn,
    autoReply,
  } = exploration;
  const step = steps[index - 1];
  const judged = step?.by === 'reply' ? steps[index - 2] : step; // la réponse ne cache pas l'avis
  const view = { title: name || t`À toi de jouer`, mark: '', color: '', text: '', note: '' };
  if (!isGraded) {
    view.title = step ? moveLabel(step) : t`À deux sur le même téléphone`;
    view.text = isOver ? '' : turn === 'w' ? t`Aux Blancs de jouer.` : t`Aux Noirs de jouer.`;
  } else if (judged?.kind) {
    const { text, color } = KIND[judged.kind];
    const change = t`Tes chances passent de ${chance(judged, 'w0')} % à ${chance(judged, 'w1')} %.`;
    const praise = judged.uci === judged.best ? `${t`C'est le meilleur coup.`} ` : '';
    Object.assign(view, {
      title: moveLabel(judged),
      mark: text,
      color,
      text: judged.text || praise + change,
    });
  } else if (judged?.by === 'user') {
    Object.assign(view, { title: moveLabel(judged), text: t`Je regarde ce coup…` });
  } else if (step) {
    Object.assign(view, { title: moveLabel(step), text: noteOf(step, steps[index - 2], isNeutral) });
    if (step.by === 'best') Object.assign(view, { mark: t`Meilleur coup`, color: 'good' });
  } else if (!name) {
    view.text = isNeutral
      ? t`Joue les deux camps, ou laisse l'ordinateur répondre. Je te dis si le coup est bon.`
      : t`Touche une pièce, puis sa case d'arrivée. Je te dis si le coup est bon.`;
  }

  if (error) view.note = error;
  else if (isOver) view.note = endText(exploration);
  else if (status === 'reply') view.note = t`L'ordinateur répond…`;
  else if (status === 'step') view.note = t`Je cherche le meilleur coup…`;
  else if (!autoReply) view.note = status || !step || !isGraded ? '' : whoPlays(exploration);
  else if (step?.by === 'reply') view.note = t`L'ordinateur répond ${spoken(step.san)}. À toi.`;
  else if (step?.by === 'line' && !status) view.note = t`Continue avec ▶, ou joue ton propre coup.`;
  return view;
}

/** Avis, résumé de la suite et liste des coups, à placer sous l'échiquier. */
export function explorationPanel(exploration) {
  const { steps, index, title: name, side, fen, isNeutral } = exploration;
  const { title, mark, color, text, note } = describeExploration(exploration);
  const start = steps[0]?.before || fen;
  const evaluation = exploration.evaluation(start);
  const idea = name && evaluation?.pv.length ? summarize(start, evaluation, side) : '';
  const rows = steps.map((move, i) => {
    const kind = KIND[move.kind];
    move.told ||= noteOf(move, steps[i - 1], isNeutral);
    return `
      <button data-line="${i + 1}" aria-current="${i === index - 1}">
        <strong>${esc(moveLabel(move))}</strong> ${kind ? `<span class="${kind.color}">${kind.text}.</span> ` : ''}${esc(move.told)}
      </button>`;
  });
  return `
    ${arrowLegend(arrowsIn(exploration))}
    ${name && index ? `<small>${esc(name)}</small>` : ''}
    <h2>${esc(title)} ${mark ? `<span class="${color}">${mark}</span>` : ''}</h2>
    <p>${esc(text)}</p>
    ${note ? `<p><strong>${esc(note)}</strong></p>` : ''}
    ${idea ? `<p>${esc(idea)}</p>` : ''}
    ${rows.length ? `<h3>${t`Toute la suite`}</h3><div class="steps">${rows.join('')}</div>` : ''}`;
}

/** Boutons d'un essai. Les écrans les placent sous l'échiquier, dans un élément « tools two ». */
export const toolsHtml = (quit) => `
  <button data-act="line" class="main">${t`Meilleurs coups`}</button>
  <button data-act="undo">${t`Annuler le coup`}</button>
  <button data-act="auto">${t`Adversaire : l'ordi`}</button>
  ${quit ? `<button data-act="quit">${quit}</button>` : ''}`;

/** Les boutons restent en place, seuls leur texte et leur état changent : un appui n'est jamais perdu. */
export function drawTools(element, exploration, quit = '') {
  if (!element.querySelector('[data-act=line]')) element.innerHTML = toolsHtml(quit);
  const { index, status, isOver, canGoBackToLine, autoReply, isGraded } = exploration;
  const [line, undo, auto] = element.children;
  line.hidden = auto.hidden = !isGraded; // à deux, le moteur ne s'en mêle pas
  // Contre l'ordinateur, les meilleurs coups se déroulent. En jouant les deux camps, un seul à la fois.
  line.textContent = status === 'line' ? t`Pause` : autoReply ? t`Meilleurs coups` : t`Meilleur coup`;
  line.disabled = isOver && status !== 'line';
  undo.dataset.act = canGoBackToLine ? 'backToLine' : 'undo';
  undo.textContent = canGoBackToLine ? t`Annuler l'essai` : t`Annuler le coup`;
  undo.disabled = !canGoBackToLine && !index;
  auto.textContent = autoReply ? t`Adversaire : l'ordi` : t`Adversaire : moi`;
  auto.setAttribute('aria-pressed', autoReply);
}

/** Réglages de drawSteps pour un essai. */
export function stepsIn(exploration) {
  const { index, steps, isOver, status, isGraded, autoReply } = exploration;
  const isAtEnd = index === steps.length;
  const isSearching = status === 'step';
  // L'utilisateur joue les deux camps : ▶ et ⏯ revoient les coups joués, sans en ajouter.
  if (!autoReply) {
    return { noBack: !index, noForward: isAtEnd, text: steps[index - 1]?.note };
  }
  // Au bout, ▶ continue : le moteur joue le meilleur coup, et il a sa propre lecture.
  return {
    noBack: !index,
    noForward: isSearching || (isAtEnd && (isOver || !isGraded)),
    noLast: isAtEnd,
    isPlaying: status === 'line',
    canPlay: !isOver && isGraded,
  };
}

/** @param {'first'|'prev'|'next'|'last'} direction */
export function moveIn(exploration, direction) {
  if (direction === 'next') exploration.next();
  else exploration.goTo(stepTo(direction, exploration.index, exploration.steps.length));
}

/** ⏯ : le moteur déroule la suite. @returns {boolean} false : l'utilisateur joue les deux camps, lecture habituelle */
export const togglePlayIn = (exploration) => exploration.autoReply && runTool(exploration, 'line');

/** Boutons de toolsHtml, sauf « quit » qui dépend de l'écran. @returns {boolean} true si le bouton est à nous */
export function runTool(exploration, action) {
  const run = {
    line: () => {
      if (exploration.status === 'line') exploration.pause();
      else if (exploration.autoReply) exploration.playLine();
      else exploration.playBest();
    },
    undo: exploration.undo,
    backToLine: exploration.backToLine,
    auto: exploration.toggleAutoReply,
  }[action];
  run?.();
  return Boolean(run);
}

/** Le coup prévu en bleu ; sur un coup faible, ce coup en rouge et le meilleur en vert. */
export function arrowsIn({ steps, index }) {
  const [last, upcoming] = [steps[index - 1], steps[index]];
  if (last?.text && last.best && last.best !== last.uci) {
    return [
      { ...last, role: 'bad', label: last.mine ? t`Ton coup` : t`Son coup` },
      { ...fromUci(last.best), role: 'best' },
    ];
  }
  return upcoming?.by === 'line' ? [{ ...upcoming, role: 'plan', label: t`Le coup suivant` }] : [];
}

/** Position de l'essai sur l'échiquier et la barre. */
export function drawExploration(exploration, { board, bar, flip }) {
  const { steps, index, fen, isGraded } = exploration;
  const last = steps[index - 1];
  const bad = last?.kind === 'mistake' || last?.kind === 'blunder';
  bar.hidden = !isGraded;
  if (isGraded) drawChances(bar, fen, { evaluation: exploration.evaluation() });
  drawBoard({ element: board, fen, last, bad, arrows: arrowsIn(exploration), flip });
}

// ---------- Essai par-dessus un autre écran ----------

/**
 * Échiquier libre ouvert par-dessus un exercice, un problème ou une partie : l'écran d'origine attend dessous.
 * @param {object} elements { board, bar, steps, panel, tools }
 * @param {object} options
 * @param {string} options.quit texte du bouton de retour
 * @param {() => void} options.redraw redessine l'écran
 */
export function createOverlay({ board, bar, steps, panel, tools }, { quit, redraw }) {
  let exploration = null;
  let isFlipped = false;
  const close = () => {
    exploration?.stop();
    exploration = null;
    tools.hidden = true;
  };
  const leave = () => {
    close();
    redraw();
  };
  tools.onclick = (event) => {
    const action = event.target.closest('button')?.dataset.act;
    if (action === 'quit') leave();
    else if (action) runTool(exploration, action);
  };
  panel.addEventListener('click', (event) => {
    const line = event.target.closest('[data-line]')?.dataset.line;
    if (line) exploration?.goTo(+line);
  });
  pauseOnTouch(board, () => exploration);
  return {
    get isOpen() {
      return Boolean(exploration);
    },
    get current() {
      return exploration;
    },
    /** @param {object} options voir createExploration ; `flip` : vu du côté des noirs */
    open({ fen, side, flip = side === 'b', ...options }) {
      const opened = openExploration(fen, side, () => exploration === opened && redraw(), options);
      exploration = opened;
      isFlipped = flip;
      return opened;
    },
    close,
    draw() {
      drawExploration(exploration, { board, bar, flip: isFlipped });
      drawSteps(steps, stepsIn(exploration));
      panel.innerHTML = explorationPanel(exploration);
      tools.hidden = false;
      drawTools(tools, exploration, quit);
    },
    step: (direction) => moveIn(exploration, direction),
    /** Pour initSteps : ⏯ déroule la suite de l'essai, si l'ordinateur joue l'adversaire. */
    togglePlay() {
      return Boolean(exploration) && togglePlayIn(exploration);
    },
  };
}
