// L'échiquier libre, le même partout : jouer les deux camps, faire répondre l'ordinateur, dérouler les
// meilleurs coups, puis revenir où l'on était. Chaque écran fournit ses éléments ; la logique est dans
// chess/explore.js.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawChances } from '../bar.js';
import { arrowLegend, drawBoard } from '../board.js';
import { chancesFor, fromUci } from '../chess/analysis.js';
import { createExploration } from '../chess/explore.js';
import { describeMove, summarize } from '../chess/lines.js';
import { KIND, moveLabel, spoken } from '../chess/words.js';
import { esc, icon } from '../dom.js';
import { react, reactToGrade } from '../fun.js';
import { t } from '../i18n.js';
import { radarHtml, radarOf } from '../radar.js';
import { drawSteps, stepTo, stopAutoplay } from '../steps.js';

const SHOWN_TRIES = 4;

let current = null; // dernier essai ouvert : un seul déroule sa suite à la fois

/** Commence un essai de coups. Paramètres : voir createExploration. */
export function openExploration(fen, side, onChange, options) {
  stopBackground();
  stopAutoplay(); // sinon elle avancerait dans cet échiquier
  current?.stop();
  // Un essai remplacé par un autre ne dessine plus rien, même si le moteur lui répond en retard.
  const opened = createExploration(fen, side, () => current === opened && onChange(), options);
  current = opened;
  return opened;
}

/** Cet essai est-il encore celui de l'écran ? */
export const isCurrent = (exploration) => current === exploration;

const trials = []; // essais ouverts par-dessus un écran : { tools, leave }

/** Un écran où l'on peut essayer des coups : `leave` ramène à ce qu'on faisait, `tools` est visible pendant l'essai. */
export const registerTrial = (tools, leave) => trials.push({ tools, leave });

/** Le « ‹ » du haut ferme d'abord l'essai, au lieu de quitter la partie ou l'exercice qui attend dessous. */
export function leaveTrial() {
  const open = trials.find(({ tools }) => tools.getClientRects().length);
  open?.leave();
  return Boolean(open);
}

/** Quand l'appli passe à l'arrière-plan, le moteur s'arrête aussi. */
document.addEventListener('visibilitychange', () => {
  if (document.hidden && current?.status === 'line') current.pause();
});

/** Joue un coup de l'utilisateur, et réagit à sa note. */
export async function playIn(exploration, move) {
  const step = await exploration.play(move);
  if (current !== exploration) return;
  if (step.isFound) react('tick');
  else if (step.mine) reactToGrade(step.kind);
}

/** Pour createMoveInput : camp qui peut jouer, ou null pendant que le moteur joue ou réfléchit. */
export function turnIn({ status, turn, computer }) {
  // En jouant les deux camps, on n'attend pas la note de son coup pour jouer le suivant.
  const isFree = !status || (status === 'grading' && !computer);
  return isFree ? turn : null;
}
export const positionIn = (exploration) => new Chess(exploration.fen);

/** Pour createMoveInput : camp dont on peut toucher une pièce même si c'est à l'ordinateur de jouer. */
export function ownIn({ computer, side, isOver }) {
  if (!computer || isOver) return null;
  return computer.length === 2 ? side : computer === 'w' ? 'b' : 'w';
}

/**
 * Toucher l'échiquier pendant que la suite se déroule l'arrête : le même appui choisit la pièce à jouer.
 * En phase de capture, pour passer avant createMoveInput.
 */
export function pauseOnTouch(board, find) {
  board.addEventListener(
    'click',
    () => {
      const exploration = find();
      if (exploration?.status === 'line') exploration.pause();
    },
    true,
  );
}

/**
 * « Continuer la partie » après un exercice : le coup conseillé est joué s'il ne l'était pas encore, puis
 * l'adversaire répond. Ensuite, l'utilisateur joue sa couleur.
 */
export function continueIn(exploration) {
  if (exploration.turn === exploration.side) exploration.playBest();
  else exploration.reply();
}

/** Pourquoi on ne peut pas continuer : la partie est finie. '' tant qu'elle ne l'est pas. */
export function overText(chess) {
  if (!chess.isGameOver()) return '';
  return chess.isCheckmate() ? t`Échec et mat : la partie s'arrête là.` : t`Partie nulle : elle s'arrête là.`;
}

/** Au-dessus du résultat : l'exercice est fini, quoi qu'on joue ensuite. */
export const doneTag = (text) => `<span class="tag done">${icon('check')} ${text}</span>`;

// ---------- Dessin ----------

/** Chances de l'utilisateur avant ('w0') ou après ('w1') un coup, quel que soit le camp qui joue. */
const chance = (step, when) => Math.round(step.mine ? step[when] : 100 - step[when]);

export const changeText = (before, after) =>
  before === after
    ? t`Tes chances restent à ${after} %.`
    : t`Tes chances passent de ${before} % à ${after} %.`;

/** Ce que fait un coup de la ligne : son texte écrit d'avance, sinon sa description. */
export const noteOf = (move, previous, isNeutral = false) =>
  move.note || told(describeMove(move, previous), isNeutral, move.mine);
/** « Ton coup prend le pion en e5. », à partir de ce que rend describeMove. */
export const told = (deed, isNeutral, isMine) =>
  isNeutral ? t`Ce coup ${deed}.` : isMine ? t`Ton coup ${deed}.` : t`Sa réponse ${deed}.`;

function endText({ fen, turn, side, isNeutral }) {
  const chess = new Chess(fen);
  if (!chess.isCheckmate())
    return chess.isGameOver() ? t`Partie nulle.` : t`La position se répète : partie nulle.`;
  if (isNeutral)
    return turn === 'w' ? t`Échec et mat : les Noirs gagnent.` : t`Échec et mat : les Blancs gagnent.`;
  return turn === side ? t`Tu es mat.` : t`Échec et mat, bravo !`;
}

/** ⏯ ne joue jamais une couleur réglée sur « Moi » : dire comment avancer. */
const waitText = (turn) =>
  turn === 'w'
    ? t`À toi : les Blancs sont sur « Moi ». Joue, ou mets-les sur « L'ordi ».`
    : t`À toi : les Noirs sont sur « Moi ». Joue, ou mets-les sur « L'ordi ».`;

/** Quand l'utilisateur joue les deux camps : quelles pièces il doit déplacer maintenant. */
function whoPlays({ turn, side, isNeutral }) {
  if (isNeutral) return turn === 'w' ? t`Aux Blancs de jouer.` : t`Aux Noirs de jouer.`;
  if (turn === side) return t`À toi de jouer.`;
  return turn === 'w' ? t`Joue pour l'adversaire : les Blancs.` : t`Joue pour l'adversaire : les Noirs.`;
}

/**
 * Avis sur le coup affiché.
 * @returns {{title: string, mark: string, color: string, text: string, note: string, better: string}}
 *   mark : « Bon coup », etc. ; better : ce que fait ce coup, et celui qu'il fallait jouer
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
    computer,
    isWaiting,
  } = exploration;
  const isItsTurn = computer === turn; // jamais quand il joue seul : l'utilisateur peut prendre la main
  const step = steps[index - 1];
  const judged = step?.by === 'reply' ? steps[index - 2] : step; // la réponse ne cache pas l'avis
  const view = { title: name || t`À toi de jouer`, mark: '', color: '', text: '', note: '', better: '' };
  if (!isGraded) {
    view.title = step ? moveLabel(step) : t`À deux sur le même téléphone`;
    view.text = isOver ? '' : turn === 'w' ? t`Aux Blancs de jouer.` : t`Aux Noirs de jouer.`;
  } else if (judged?.kind) {
    const { text, color } = KIND[judged.kind];
    const change = changeText(chance(judged, 'w0'), chance(judged, 'w1'));
    const praise = judged.uci === judged.best ? `${t`C'est le meilleur coup.`} ` : '';
    Object.assign(view, {
      title: moveLabel(judged),
      mark: text,
      color,
      text: judged.text || praise + change,
      better: [noteOf(judged, steps[steps.indexOf(judged) - 1], isNeutral), betterText(judged)]
        .join(' ')
        .trim(),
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
  else if (isWaiting) view.note = waitText(turn);
  else if (!computer) view.note = status || !step || !isGraded ? '' : whoPlays(exploration);
  else if (step?.by === 'user' && !isItsTurn && !status) view.note = t`À toi. L'ordi répondra à ton coup.`;
  else if (step?.by === 'reply') view.note = t`L'ordinateur répond ${spoken(step.san)}. À toi.`;
  else if (['line', 'past'].includes(step?.by) && !status)
    view.note = isItsTurn
      ? t`Au tour de l'ordinateur : ▶ le fait jouer.`
      : computer.length === 2
        ? t`Continue avec ▶, ou joue ton propre coup.`
        : t`À toi de jouer.`;
  return view;
}

/** Le coup qu'il fallait jouer à la place, et ce qu'il fait. */
export function betterText({ before, best, uci }) {
  if (!best || best === uci) return '';
  const move = new Chess(before).move(fromUci(best));
  return t`À la place, ${spoken(move.san)} ${describeMove(move)}.`;
}

/**
 * Une suite racontée coup par coup. Un appui sur un coup l'ouvre à cet endroit.
 * @param {string} name valeur de data-story sur les boutons
 * @param {object[]} moves coups donnés par playLine
 * @param {'w'|'b'} side camp de l'utilisateur
 * @param {object} [before] coup joué juste avant cette suite
 */
export function storyHtml(name, moves, side, before) {
  const rows = moves.map((move, i) => {
    const previous = moves[i - 1] || before;
    const deed = describeMove(move, previous);
    const isMine = move.color === side;
    const text = isMine ? t`Ton coup ${deed}.` : previous ? t`Sa réponse ${deed}.` : t`Son coup ${deed}.`;
    return `
      <button data-story="${name}" data-at="${i + 1}">
        <strong>${esc(moveLabel(move))}</strong> ${esc(text)}
      </button>`;
  });
  return `<div class="steps">${rows.join('')}</div>`;
}

const AUTHOR = { user: t`Toi`, past: t`Partie` };

/** Chances du camp `side` au bout d'un essai, d'après la dernière position étudiée. */
function chanceAtEnd(exploration, line, shared, side) {
  const seen = line.slice(shared).findLast(({ after }) => exploration.evaluation(after));
  // Le meilleur coup garde les chances de la position : inutile de l'étudier pour le savoir.
  const isBest = line[shared].by !== 'user' && line[shared].by !== 'past';
  const evaluation = exploration.evaluation(seen ? seen.after : isBest ? line[shared].before : '');
  return evaluation && Math.round(chancesFor(evaluation, side));
}

/** Les essais faits depuis la même position, avec ce que chacun donne. Un appui y ramène. */
export function triesHtml(exploration) {
  const { tries, steps, isGraded, isNeutral, side } = exploration;
  if (!isGraded || !tries.length) return '';
  const shown = tries.slice(0, SHOWN_TRIES);
  const from = Math.max(...shown.map(({ shared }) => shared));
  const lines = [
    steps[from] && { line: steps, shared: from, isCurrent: true },
    ...shown.map((other, i) => ({ ...other, i })),
  ].filter(Boolean);
  if (lines.length < 2) return '';
  const camp = isNeutral ? 'w' : side;
  const chances = lines.map(({ line, shared }) => chanceAtEnd(exploration, line, shared, camp));
  const top = Math.max(...chances.map((chance) => chance ?? 0));
  const rows = lines.map(({ line, shared, isCurrent, i }, row) => {
    const chance = chances[row];
    return `
      <button ${isCurrent ? 'aria-current="true"' : `data-try="${i}"`}>
        <span class="tag">${AUTHOR[line[shared].by] || t`Ordi`}</span>
        <strong>${esc(moveLabel(line[shared]))}</strong>
        <b class="${chance === top ? 'good' : ''}">${chance == null ? '…' : `${chance} %`}</b>
      </button>`;
  });
  return `
    <h3>${isNeutral ? t`Compare les essais : chances des Blancs` : t`Compare les essais : tes chances`}</h3>
    <div class="tries">${rows.join('')}</div>`;
}

/** Un appui dans le panneau : un coup de la suite, ou un autre essai. */
export function openFromPanel(exploration, target) {
  const { line, try: other } = target.closest('[data-line], [data-try]')?.dataset || {};
  if (line) exploration.goTo(+line);
  else if (other) exploration.openTry(exploration.tries[other].line);
}

/** Menaces dans la position affichée. À deux sans aide, on ne dit rien. */
export function radarIn(exploration) {
  const { fen, turn, side, isNeutral, isGraded } = exploration;
  const arrows = arrowsIn(exploration);
  return isGraded ? radarOf(fen, isNeutral ? turn : side, arrows) : { dangers: [], arrows };
}

/**
 * Menace, avis, résumé de la suite et liste des coups, à placer sous l'échiquier.
 * @param {() => void} redraw redessine l'écran
 */
export function explorationPanel(exploration, redraw) {
  const { steps, index, title: name, side, fen, isNeutral } = exploration;
  const { title, mark, color, text, note, better } = describeExploration(exploration);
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
  // Le dernier coup se lit en premier, sans descendre. Ce qui est prévu après garde son ordre.
  const isInTitle = index > 0 && title === moveLabel(steps[index - 1]); // inutile de le répéter dans la liste
  const list = (name, moves) =>
    moves.length ? `<h3>${name}</h3><div class="steps">${moves.join('')}</div>` : '';
  const radar = radarIn(exploration);
  return `
    ${radarHtml(radar, redraw)}
    <h2>${esc(title)} ${mark ? `<span class="${color}">${mark}</span>` : ''}</h2>
    ${note ? `<p><strong>${esc(note)}</strong></p>` : ''}
    <p>${esc(text)}</p>
    ${better ? `<p>${esc(better)}</p>` : ''}
    ${arrowLegend(radar.arrows)}
    ${triesHtml(exploration)}
    ${list(t`Les coups, le dernier en premier`, rows.slice(0, isInTitle ? index - 1 : index).reverse())}
    ${list(t`Et ensuite`, rows.slice(index))}
    ${idea ? `<h3>${esc(name)}</h3><p>${esc(idea)}</p>` : ''}`;
}

const tool = (act, name, text) => `<button data-act="${act}">${icon(name)}<span>${text}</span></button>`;

/**
 * Boutons d'un essai, les mêmes sous chaque échiquier : revenir, annuler, meilleur coup, puis qui joue chaque couleur.
 * @param {{act: 'quit'|'home', text: string}} back retour à ce qu'on regardait : « quit » ferme l'essai (« Revenir jouer »),
 *   « home » revient sur la variante si on l'a quittée, sinon au début
 *   `next`, s'il est là : texte du bouton qui passe à l'exercice suivant, '' pour le cacher
 */
const toolsHtml = (back) => `
  ${tool(back.act, 'back', back.text)}
  ${tool('undo', 'undo', t`Annuler`)}
  ${tool('bestMove', 'bulb', t`Meilleur coup`)}
  ${'next' in back ? tool('next', 'next', '') : ''}
  <div class="who">${playerHtml('w', t`Qui joue les Blancs`)}${playerHtml('b', t`Qui joue les Noirs`)}</div>`;

/** « Moi / L'ordi » pour une couleur, à côté de son roi. */
const playerHtml = (color, label) => `
  <div role="group" aria-label="${label}">
    <svg class="pc" viewBox="0 0 40 40" aria-hidden="true"><use href="#${color}k"/></svg>
    ${tool(`${color}-me`, 'person', t`Moi`)}
    ${tool(`${color}-computer`, 'robot', t`L'ordi`)}
  </div>`;

/** Les boutons restent en place, seul leur état change : un appui n'est jamais perdu. */
export function drawTools(element, exploration, back) {
  if (!element.querySelector('.who')) element.innerHTML = toolsHtml(back);
  const { index, status, isOver, isAway, computer, isGraded, turn } = exploration;
  const find = (act) => element.querySelector(`[data-act=${act}]`);
  find('undo').disabled = !index;
  find('bestMove').disabled = isOver;
  find('bestMove').hidden = element.querySelector('.who').hidden = !isGraded; // à deux, le moteur ne s'en mêle pas
  if (back.act === 'quit') find('quit').lastElementChild.textContent = back.text;
  if (find('next')) {
    find('next').hidden = !back.next;
    find('next').lastElementChild.textContent = back.next;
  }
  if (back.act === 'home') {
    find('home').disabled = !index && !isAway;
    find('home').lastElementChild.textContent = isAway ? back.text : t`Au début`;
  }
  for (const color of 'wb') {
    const isComputer = computer.includes(color);
    find(`${color}-me`).setAttribute('aria-pressed', !isComputer);
    find(`${color}-computer`).setAttribute('aria-pressed', isComputer);
    const isBusy = turn === color && ['reply', 'step', 'line'].includes(status);
    find(`${color}-computer`).classList.toggle('busy', isBusy);
  }
}

/** Réglages de drawSteps pour un essai. */
export function stepsIn({ index, steps, isOver, status, isGraded }) {
  const isAtEnd = index === steps.length;
  const isSearching = status === 'step';
  // Au bout, ▶ continue : le moteur joue le meilleur coup. Et ⏯ lui fait jouer ses couleurs.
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

/** ⏯ : l'ordinateur joue ses couleurs, ou s'arrête. */
export function togglePlayIn(exploration) {
  if (exploration.status === 'line') exploration.pause();
  else exploration.playLine();
  return true;
}

/** Boutons de toolsHtml, sauf « quit » qui dépend de l'écran. */
export function runTool(exploration, action) {
  const run = {
    home: exploration.goHome,
    undo: exploration.undo,
    bestMove: exploration.playBest,
    'w-me': () => exploration.setComputer('w', false),
    'w-computer': () => exploration.setComputer('w', true),
    'b-me': () => exploration.setComputer('b', false),
    'b-computer': () => exploration.setComputer('b', true),
  }[action];
  run?.();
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
  return ['line', 'past'].includes(upcoming?.by)
    ? [{ ...upcoming, role: 'plan', label: t`Le coup suivant` }]
    : [];
}

/** Position de l'essai sur l'échiquier et la barre. */
export function drawExploration(exploration, { board, bar, flip }) {
  const { steps, index, fen, isGraded } = exploration;
  const last = steps[index - 1];
  const bad = last?.kind === 'mistake' || last?.kind === 'blunder';
  bar.hidden = !isGraded;
  if (isGraded) drawChances(bar, fen, { evaluation: exploration.evaluation() });
  drawBoard({ element: board, fen, last, bad, arrows: radarIn(exploration).arrows, grade: last?.kind, flip });
}

// ---------- Essai par-dessus un autre écran ----------

/**
 * Échiquier libre ouvert par-dessus un exercice, un problème ou une partie : l'écran d'origine attend dessous.
 * @param {object} elements { board, bar, steps, panel, tools }
 * @param {object} options
 * @param {() => string} options.quit texte du bouton de retour
 * @param {() => void} options.redraw redessine l'écran
 * @param {() => string} [options.done] rappel que l'exercice est fini, '' s'il ne l'est pas
 * @param {{text: () => string, run: () => void}} [options.next] passe à la suite sans repasser par l'exercice
 */
export function createOverlay({ board, bar, steps, panel, tools }, { quit, redraw, done, next }) {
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
  registerTrial(tools, leave);
  tools.onclick = (event) => {
    const action = event.target.closest('button')?.dataset.act;
    if (action === 'quit') leave();
    else if (action === 'next') next.run();
    else if (action) runTool(exploration, action);
  };
  panel.addEventListener('click', (event) => {
    if (exploration) openFromPanel(exploration, event.target);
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
      const text = done?.();
      panel.innerHTML = `${text ? doneTag(text) : ''}${explorationPanel(exploration, redraw)}`;
      tools.hidden = false;
      drawTools(tools, exploration, {
        act: 'quit',
        text: quit(),
        ...(next && { next: done() && next.text() }),
      });
    },
    step: (direction) => moveIn(exploration, direction),
    /** Pour initSteps : ⏯ fait jouer ses couleurs à l'ordinateur. */
    togglePlay() {
      return Boolean(exploration) && togglePlayIn(exploration);
    },
  };
}
