// « Apprendre » : séance du jour, ouvertures choisies selon les résultats, leçons.
import { paceText } from '../chess/pace.js';
import { drawChances } from '../bar.js';
import { arrowLegend, drawBoard } from '../board.js';
import { analysisOf } from '../chess/evaluations.js';
import { explainRival, facedIn, loadRatings, weaknessOf } from '../chess/rival.js';
import { createWhy } from '../chess/why.js';
import { createContinuation } from '../chess/continuation.js';
import { ADVICE, GROUP_NAME } from '../chess/mistakes.js';
import { linesOf, OPENINGS, parseLine } from '../chess/openings.js';
import { ENOUGH_GAMES } from '../chess/repertoire.js';
import { LESSONS } from '../chess/themes.js';
import { EXERCISE_LEVEL } from '../chess/opponent.js';
import { isDue, KNOWN_LEVEL, reviewOf } from '../data/progress.js';
import { $, moveChips, esc, plural } from '../dom.js';
import { drawSteps, initSteps, stepTo } from '../steps.js';
import { insights, openingsToLearn, repliesSeen } from '../insights.js';
import { drawDefence } from './defence.js';
import { trainingTiles } from './home.js';
import { startTraining } from './play.js';
import { link } from './progress.js';
import { capital, spoken } from '../chess/words.js';

const percent = (value) => `${Math.round(100 * value)} %`;

/** Trois traits : le niveau de révision atteint. */
function levels(ids) {
  const level = ids.length ? Math.min(...ids.map((id) => reviewOf(id).level)) : 0;
  const marks = Array.from({ length: KNOWN_LEVEL }, (_, i) => `<i class="${i < level ? 'on' : ''}"></i>`);
  return `<span class="levels" role="img" aria-label="Niveau ${level} sur ${KNOWN_LEVEL}">${marks.join('')}</span>`;
}

const lineIds = (openingId) => linesOf(openingId).map((line) => `ouv/${line.id}`);

/** Pourquoi cette ouverture est proposée, avec les chiffres. */
function reasonFor({ id, reason }, { openings, advice }) {
  const result = openings.get(id);
  if (reason === 'new') return ADVICE[advice].why;
  const facts = `${percent(result.score)} des points sur ${result.count} partie${plural(result.count)}`;
  if (reason === 'weak') {
    return `Ton point faible : ${facts}, alors que le niveau de tes adversaires laissait attendre ${percent(result.expected)}.`;
  }
  return `Pas de vraie faiblesse ici. C'est la plus fréquente dans tes parties : ${facts}.`;
}

const REASON_TAG = { weak: 'À renforcer', frequent: 'À consolider', new: 'Nouvelle, selon tes erreurs' };

function openingCard(choice, info) {
  const { name, side } = OPENINGS[choice.id];
  return `
    <button class="card" data-go="ouverture-${choice.id}">
      <span class="tag">${REASON_TAG[choice.reason]}</span>
      <h3>${esc(name)}</h3>
      <small>Avec les ${side === 'w' ? 'blancs' : 'noirs'}</small>
      <p>${esc(reasonFor(choice, info))}</p>
    </button>`;
}

const lessonRow = ([id, { name, goal }]) => `
  <button class="row plain" data-go="lecon-${id}">
    <span><strong>${esc(name)}</strong><small>${esc(goal)}</small></span>
    <span class="end">${levels([`lecon/${id}`])}</span>
  </button>`;

/** Rubriques d'« Apprendre » : une page chacune, #apprendre-<clé>. */
const SECTIONS = {
  ouvertures: {
    name: 'Ouvertures',
    icon: 'book',
    text: 'Celles à travailler selon tes résultats',
    draw: openingsSection,
  },
  tactique: { name: 'Tactique', icon: 'bolt', text: 'Fourchette, clouage, mats…', draw: tacticsSection },
  strategie: {
    name: 'Stratégie',
    icon: 'target',
    text: 'Où placer tes pièces, quel plan suivre',
    draw: strategySection,
  },
  finales: {
    name: 'Finales',
    icon: 'flag',
    text: 'Gagner quand il reste peu de pièces',
    draw: endgamesSection,
  },
  defense: {
    name: 'Me défendre',
    icon: 'shield',
    text: 'Répondre à ce que jouent tes adversaires',
    draw: () => drawDefence(),
  },
  exercices: {
    name: 'Exercices',
    icon: 'puzzle',
    text: 'Problèmes, série éclair, coup sûr ou gaffe',
    draw: trainingTiles,
  },
};

/** @param {string} [key] rubrique, ou rien pour le menu */
export async function drawLearn(key) {
  if (!key) return drawMenu();
  if (!SECTIONS[key]) return null;
  const { name, draw } = SECTIONS[key];
  const content = await draw(await insights());
  const page = typeof content === 'string' ? { html: content } : content;
  const chips = Object.entries(SECTIONS).map(
    ([id, section]) =>
      `<button data-go="apprendre-${id}"${id === key ? ' aria-current="page"' : ''}>${section.name}</button>`,
  );
  return {
    ...page,
    title: name,
    html: `<nav class="chips" aria-label="Rubriques">${chips.join('')}</nav>${page.html}`,
    draw() {
      // La rubrique ouverte reste visible dans la barre, qui défile de gauche à droite.
      $('page').querySelector('.chips [aria-current]').scrollIntoView({ inline: 'center', block: 'nearest' });
      page.draw?.();
    },
  };
}

function drawMenu() {
  const due = Object.keys(OPENINGS)
    .flatMap(lineIds)
    .filter((id) => reviewOf(id).tries && isDue(id)).length;
  const rows = Object.entries(SECTIONS).map(([id, section]) =>
    link(`apprendre-${id}`, section.icon, section.name, section.text),
  );
  return `
    <div class="card cta">
      <span class="tag">Environ 10 minutes</span>
      <h2>Ta séance du jour</h2>
      <p>Surtout tes propres fautes, puis tes ouvertures, tes adversaires et un peu de tactique.
        ${due ? `${due} variante${plural(due)} à réviser aujourd'hui.` : ''}</p>
      <button class="main big" data-go="seance-jour">Commencer</button>
    </div>
    <h2>Les rubriques</h2>
    <div class="group">${rows.join('')}</div>`;
}

function openingsSection(info) {
  const choices = openingsToLearn(info);
  return `
    <p class="hint">Choisies d'après tes parties ${paceText()}. Elles changent avec tes résultats et laissent la
      place aux suivantes quand tu les sais.</p>
    <div style="margin-top:12px">
      ${choices.map((choice) => openingCard(choice, info)).join('') || `<p class="empty">Il me faut quelques parties ${paceText()} pour choisir.</p>`}
    </div>
    <button class="wide" style="margin-top:10px" data-go="ouvertures">Tout mon répertoire et mes résultats</button>`;
}

/** Leçons d'un type ; celles qui corrigent les erreurs les plus fréquentes passent devant. */
function lessonsOf(isWanted, { counts }) {
  const weight = ([, { group }]) => counts[group] || 0;
  return Object.entries(LESSONS)
    .filter(([, lesson]) => isWanted(lesson))
    .sort((a, b) => weight(b) - weight(a));
}

const lessonGroup = (lessons) =>
  `<div class="group" style="margin-top:12px">${lessons.map(lessonRow).join('')}</div>`;

function tacticsSection(info) {
  const lessons = lessonsOf((lesson) => !lesson.isStrategy && !lesson.isEndgame, info);
  const hint = info.advice
    ? `<p class="hint">Les leçons liées à ton erreur n° 1 (${esc(GROUP_NAME[info.advice].toLowerCase())}) sont en premier.</p>`
    : '';
  return hint + lessonGroup(lessons);
}

function strategySection(info) {
  return lessonGroup(lessonsOf((lesson) => lesson.isStrategy, info));
}

function endgamesSection() {
  const endgames = Object.entries(LESSONS).filter(([, lesson]) => lesson.isEndgame); // du plus simple au plus dur
  const known = endgames.filter(([id]) => reviewOf(`lecon/${id}`).level).length;
  return `
    <p class="hint">À jouer contre l'ordinateur, de la plus simple à la plus difficile. Réussies : ${known} sur ${endgames.length}.</p>
    ${lessonGroup(endgames)}`;
}

export async function drawOpenings() {
  const { openings } = await insights();
  const section = (title, side) => {
    const rows = Object.entries(OPENINGS)
      .filter(([, opening]) => opening.side === side)
      .sort(([a], [b]) => (openings.get(b)?.count || 0) - (openings.get(a)?.count || 0))
      .map(([id, { name }]) => {
        const result = openings.get(id);
        const few = result && result.count < ENOUGH_GAMES ? ', trop peu pour conclure' : '';
        const text = result
          ? `${percent(result.score)} des points sur ${result.count} partie${plural(result.count)}${few}`
          : 'Pas encore jouée';
        const color = result?.isWeak ? 'class="bad"' : '';
        return `
          <button class="row plain" data-go="ouverture-${id}">
            <span><strong>${esc(name)}</strong><small ${color}>${text}</small></span>
            <span class="end">${levels(lineIds(id))}</span>
          </button>`;
      });
    return `<h2>${title}</h2><div class="group">${rows.join('')}</div>`;
  };
  return `
    <p class="hint">Résultats de tes dernières parties ${paceText()}. En rouge : tu fais moins bien que ce que le
      niveau de tes adversaires laissait attendre.</p>
    ${section('Avec les blancs', 'w')}
    ${section('Avec les noirs', 'b')}`;
}

export async function drawOpening(id) {
  const { name, side, idea, plan } = OPENINGS[id];
  const { openings } = await insights();
  const result = openings.get(id);
  const lines = linesOf(id);
  const personal = result && [
    `Tu as marqué ${percent(result.score)} des points en ${result.count} partie${plural(result.count)} ${paceText()}, pour ${percent(result.expected)} attendus.`,
    result.count < ENOUGH_GAMES ? "C'est trop peu de parties pour conclure." : '',
    result.recentScore == null ? '' : `Sur les 10 dernières : ${percent(result.recentScore)}.`,
    result.earlyErrors
      ? `${result.earlyErrors} grosse${plural(result.earlyErrors)} erreur${plural(result.earlyErrors)} avant le 12e coup.`
      : '',
  ];
  const { deviation } = result || {};
  const habit =
    deviation &&
    `${deviation.count} fois, tu as joué ${spoken(deviation.played.san)} ici (en rouge). La variante à apprendre joue ` +
      `${spoken(deviation.expected.san)} : ${deviation.expected.note}`;
  const html = `
    <p>${esc(idea)}</p>
    <p><strong>Ensuite :</strong> ${esc(plan)}</p>
    <button class="main big" style="margin-top:16px" data-go="seance-ouverture-${id}">Apprendre et réviser</button>
    <button class="wide" style="margin-top:8px" data-act="play">La jouer contre l'ordinateur</button>
    ${personal ? `<h2>Dans tes parties</h2><p>${personal.filter(Boolean).join(' ')}</p>` : ''}
    ${habit ? `<div class="card demo" style="margin-top:12px"><div class="bd" data-board></div><div><p>${esc(habit)}</p></div></div>` : ''}
    <h2>Les variantes</h2>
    <div class="group">${lines
      .map(
        (line) => `
          <button class="row plain" data-go="variante-${line.id}">
            <span><strong>${esc(line.name)}</strong><small>${moveChips(line.moves)}</small></span>
            <span class="end">${levels([`ouv/${line.id}`])}</span>
          </button>`,
      )
      .join('')}</div>
    <p class="hint" style="margin-top:10px">Touche une variante pour la dérouler, puis voir la suite. Trois réussites espacées de quelques jours et une variante est sue.</p>`;
  const draw = () => {
    const element = $('page').querySelector('[data-board]');
    if (!element) return;
    const { played, expected } = deviation;
    drawBoard({
      element,
      fen: played.before,
      arrows: [{ ...played, role: 'bad' }, expected],
      flip: side === 'b',
    });
  };
  const play = () => {
    const line = lines[Math.floor(Math.random() * lines.length)];
    startTraining({ side, name, book: line.moves.map((move) => move.san) });
  };
  return { html, draw, title: name, actions: { play } };
}

/**
 * Échiquier avec « coup précédent / suivant », prolongé par les meilleurs coups du moteur.
 * @param {{moves: object[], fen?: string, side: 'w'|'b'}} options
 */
function lineViewer({ moves, fen, side }) {
  const draw = () => {
    const page = $('page');
    const board = page.querySelector('[data-board]');
    if (!board) return; // l'écran a changé pendant la recherche
    const bar = page.querySelector('.chances');
    const steps = page.querySelector('.movebar');
    const [help] = page.querySelectorAll('[data-act=rival]');
    initSteps(steps, (step) => actions[step]());
    if (why) {
      const { arrows, last, fen: shown, title, text } = why.step;
      drawChances(bar, shown);
      drawBoard({ element: board, fen: shown, last, arrows, flip: side === 'b' });
      page.querySelector('.mv').innerHTML =
        `${arrowLegend(arrows)}<strong>${esc(title)}</strong><br>${esc(text)}`;
      drawSteps(steps, { noBack: why.isFirst, noForward: why.isLast, text });
      help.hidden = false;
      help.textContent = 'Fermer l’explication';
      return;
    }
    const { last, upcoming, isBeyond, isAtEnd, isOver, busy, error } = line;
    help.hidden = busy || !last || last.color === side;
    help.textContent = 'Et son coup ?';
    const weakness = last && last.color !== side ? weaknessOf(last) : '';
    drawChances(bar, line.fen);
    drawBoard({ element: board, fen: line.fen, last, arrow: upcoming, flip: side === 'b' });
    const tag = isBeyond ? '<span class="tag">La suite, avec les meilleurs coups</span><br>' : '';
    const more = isAtEnd && !isOver ? ' Continue pour voir la suite.' : '';
    page.querySelector('.mv').innerHTML = last
      ? `${tag}<strong>${esc(capital(spoken(last.san)))}</strong> ${esc(error || (busy ? 'Je cherche la suite…' : `${line.note()} ${weakness}`))}${busy ? '' : more}`
      : 'Touche ⏯ pour dérouler les coups, ou ▶ pour aller un par un.';
    const noForward = busy || isOver;
    drawSteps(steps, {
      isBusy: busy,
      isPausePoint: isAtEnd, // la variante est finie : ⏯ ou ▶ continue avec le moteur
      text: isBeyond ? '' : line.note(),
      noBack: busy || !line.index,
      noForward,
      noLast: noForward || line.index === line.count,
    });
  };
  const line = createContinuation({ fen, moves, side, onChange: draw });
  let why = null; // explication du coup adverse, ouverte à la demande
  const walk = (step) => (why ? why.goTo(stepTo(step, why.index, why.count)) : null);
  const actions = {
    first: () => (why ? walk('first') : line.goTo(0)),
    prev: () => (why ? walk('prev') : line.goTo(line.index - 1)),
    next: () => (why ? walk('next') : line.next()),
    last: () => (why ? walk('last') : line.goTo(line.count)),
  };
  /** « Et son coup ? » : ouvre ou ferme l'explication. La variante reste où elle était. */
  const rival = async () => {
    if (why) {
      why = null;
      draw();
      return;
    }
    const move = line.last;
    const faced = facedIn(await repliesSeen(), move);
    if (why || line.last !== move) return;
    const opened = createWhy({
      explain: explainRival,
      loading: 'Et son coup ?',
      fen: move.after,
      last: move,
      move,
      faced,
      analyse: analysisOf,
      onChange: () => why === opened && draw(),
    });
    why = opened;
    draw();
  };
  loadRatings().then(draw);
  const html = `
    <div class="card demo">
      <div>
        <div class="chances" role="img" aria-label="Chances de gagner"></div>
        <div class="bd" data-board></div>
        <div class="movebar" role="group" aria-label="Parcourir les coups"></div>
      </div>
      <div>
        <p class="mv"></p>
        <button class="wide" style="margin-top:12px" data-act="rival" hidden>Et son coup ?</button>
      </div>
    </div>`;
  return { html, draw, actions: { rival } };
}

/** @param {string} key « <ouverture>/<numéro de variante> » */
export function drawVariation(key) {
  const [id] = key.split('/');
  const line = OPENINGS[id] && linesOf(id).find((candidate) => candidate.id === key);
  if (!line) return null;
  const { name, side, plan } = OPENINGS[id];
  const viewer = lineViewer({ moves: line.moves, side });
  return {
    html: `
      <p>${esc(name)}</p>
      <div style="margin-top:12px">${viewer.html}</div>
      <p style="margin-top:16px"><strong>Le plan :</strong> ${esc(plan)}</p>
      <button class="main big" style="margin-top:16px" data-go="seance-ouverture-${id}">Apprendre et réviser</button>
      <button class="wide" style="margin-top:8px" data-act="play">La jouer contre l'ordinateur</button>`,
    draw: viewer.draw,
    title: line.name,
    actions: {
      ...viewer.actions,
      play: () => startTraining({ side, name, book: line.moves.map((move) => move.san) }),
    },
  };
}

export async function drawLesson(id) {
  const { name, goal, method, demo, play, puzzles } = LESSONS[id];
  const moves = demo && parseLine(demo.moves, demo.fen);
  const viewer = demo && lineViewer({ moves, fen: demo.fen, side: moves[0].color });
  const html = `
    <p>${esc(goal)}</p>
    <h2>Ce qu'il faut regarder</h2>
    <ol>${method.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
    ${viewer ? `<h2>L'exemple</h2>${viewer.html}` : ''}
    ${puzzles ? `<h2>À toi</h2><button class="main big" data-go="seance-lecon-${id}">Faire une série d'exercices</button>` : ''}
    ${
      play
        ? `<h2>À toi</h2><p>${esc(play.goal)}</p>
      <button class="main big" style="margin-top:12px" data-act="play">Jouer cette position</button>`
        : ''
    }`;
  return {
    html,
    draw: viewer?.draw,
    title: name,
    actions: {
      ...viewer?.actions,
      play: () =>
        startTraining({
          fen: play.fen,
          side: play.side,
          name: play.goal,
          level: EXERCISE_LEVEL,
          exercise: {
            id: `lecon/${id}`,
            target: play.target || (play.hold ? 'draw' : 'win'),
            hold: play.hold,
          },
        }),
    },
  };
}
