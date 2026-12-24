// « Apprendre » : séance du jour, ouvertures choisies selon les résultats, leçons.
import { START_FEN } from '../chess/analysis.js';
import { paceText } from '../chess/pace.js';
import { drawChances } from '../bar.js';
import { arrowLegend, drawBoard } from '../board.js';
import { analysisOf } from '../chess/evaluations.js';
import { explainRival, facedIn, loadRatings, weaknessOf } from '../chess/rival.js';
import { createWhy } from '../chess/why.js';
import { ADVICE, GROUP_NAME } from '../chess/mistakes.js';
import { linesOf, OPENINGS, parseLine } from '../chess/openings.js';
import { ENOUGH_GAMES } from '../chess/repertoire.js';
import { LESSONS } from '../chess/themes.js';
import { EXERCISE_LEVEL } from '../chess/opponent.js';
import { isDue, KNOWN_LEVEL, reviewOf } from '../data/progress.js';
import { $, moveChips, esc, plural } from '../dom.js';
import { percent, t } from '../i18n.js';
import { createMoveInput } from '../moveInput.js';
import { radarHtml } from '../radar.js';
import { drawSteps, initSteps, stepTo } from '../steps.js';
import { insights, openingsToLearn, repliesSeen } from '../insights.js';
import { drawDefence } from './defence.js';
import {
  describeExploration,
  drawExploration,
  drawTools,
  isCurrent,
  moveIn,
  openExploration,
  openFromPanel,
  ownIn,
  pauseOnTouch,
  playIn,
  positionIn,
  radarIn,
  runTool,
  stepsIn,
  togglePlayIn,
  triesHtml,
  turnIn,
} from './explorer.js';
import { trainingTiles } from './home.js';
import { startTraining } from './play.js';
import { link } from './progress.js';
import { spoken } from '../chess/words.js';

/** Trois traits : le niveau de révision atteint. */
function levels(ids) {
  const level = ids.length ? Math.min(...ids.map((id) => reviewOf(id).level)) : 0;
  const marks = Array.from({ length: KNOWN_LEVEL }, (_, i) => `<i class="${i < level ? 'on' : ''}"></i>`);
  return `<span class="levels" role="img" aria-label="${t`Niveau ${level} sur ${KNOWN_LEVEL}`}">${marks.join('')}</span>`;
}

const lineIds = (openingId) => linesOf(openingId).map((line) => `ouv/${line.id}`);

/** Pourquoi cette ouverture est proposée, avec les chiffres. */
function reasonFor({ id, reason }, { openings, advice }) {
  const result = openings.get(id);
  if (reason === 'new') return ADVICE[advice].why;
  const facts = t`${percent(result.score)} des points sur ${result.count} partie${plural(result.count)}`;
  if (reason === 'weak') {
    return t`Ton point faible : ${facts}, alors que le niveau de tes adversaires laissait attendre ${percent(result.expected)}.`;
  }
  return t`Pas de vraie faiblesse ici. C'est la plus fréquente dans tes parties : ${facts}.`;
}

const REASON_TAG = { weak: t`À renforcer`, frequent: t`À consolider`, new: t`Nouvelle, selon tes erreurs` };

function openingCard(choice, info) {
  const { name, side } = OPENINGS[choice.id];
  return `
    <button class="card" data-go="ouverture-${choice.id}">
      <span class="tag">${REASON_TAG[choice.reason]}</span>
      <h3>${esc(name)}</h3>
      <small>${t`Avec les ${side === 'w' ? t`blancs` : t`noirs`}`}</small>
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
    name: t`Ouvertures`,
    icon: 'book',
    text: t`Celles à travailler selon tes résultats`,
    draw: openingsSection,
  },
  tactique: { name: t`Tactique`, icon: 'bolt', text: t`Fourchette, clouage, mats…`, draw: tacticsSection },
  strategie: {
    name: t`Stratégie`,
    icon: 'target',
    text: t`Où placer tes pièces, quel plan suivre`,
    draw: strategySection,
  },
  finales: {
    name: t`Finales`,
    icon: 'flag',
    text: t`Gagner quand il reste peu de pièces`,
    draw: endgamesSection,
  },
  defense: {
    name: t`Me défendre`,
    icon: 'shield',
    text: t`Répondre à ce que jouent tes adversaires`,
    draw: () => drawDefence(),
  },
  exercices: {
    name: t`Exercices`,
    icon: 'puzzle',
    text: t`Problèmes, série éclair, coup sûr ou gaffe`,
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
    html: `<nav class="chips" aria-label="${t`Rubriques`}">${chips.join('')}</nav>${page.html}`,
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
      <span class="tag">${t`Environ 10 minutes`}</span>
      <h2>${t`Ta séance du jour`}</h2>
      <p>${t`Surtout tes propres fautes, puis tes ouvertures, tes adversaires et un peu de tactique. ${due ? t`${due} variante${plural(due)} à réviser aujourd'hui.` : ''}`}</p>
      <button class="main big" data-go="seance-jour">${t`Commencer`}</button>
    </div>
    <h2>${t`Les rubriques`}</h2>
    <div class="group">${rows.join('')}</div>`;
}

function openingsSection(info) {
  const choices = openingsToLearn(info);
  return `
    <p class="hint">${t`Choisies d'après tes parties ${paceText()}. Elles changent avec tes résultats et laissent la place aux suivantes quand tu les sais.`}</p>
    <div style="margin-top:12px">
      ${choices.map((choice) => openingCard(choice, info)).join('') || `<p class="empty">${t`Il me faut quelques parties ${paceText()} pour choisir.`}</p>`}
    </div>
    <button class="wide" style="margin-top:10px" data-go="ouvertures">${t`Tout mon répertoire et mes résultats`}</button>`;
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
    ? `<p class="hint">${t`Les leçons liées à ton erreur n° 1 (${esc(GROUP_NAME[info.advice].toLowerCase())}) sont en premier.`}</p>`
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
    <p class="hint">${t`À jouer contre l'ordinateur, de la plus simple à la plus difficile. Réussies : ${known} sur ${endgames.length}.`}</p>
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
        const few = result && result.count < ENOUGH_GAMES ? t`, trop peu pour conclure` : '';
        const text = result
          ? t`${percent(result.score)} des points sur ${result.count} partie${plural(result.count)}${few}`
          : t`Pas encore jouée`;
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
    <p class="hint">${t`Résultats de tes dernières parties ${paceText()}. En rouge : tu fais moins bien que ce que le niveau de tes adversaires laissait attendre.`}</p>
    ${section(t`Avec les blancs`, 'w')}
    ${section(t`Avec les noirs`, 'b')}`;
}

export async function drawOpening(id) {
  const { name, side, idea, plan } = OPENINGS[id];
  const { openings } = await insights();
  const result = openings.get(id);
  const lines = linesOf(id);
  const personal = result && [
    t`Tu as marqué ${percent(result.score)} des points en ${result.count} partie${plural(result.count)} ${paceText()}, pour ${percent(result.expected)} attendus.`,
    result.count < ENOUGH_GAMES ? t`C'est trop peu de parties pour conclure.` : '',
    result.recentScore == null ? '' : t`Sur les 10 dernières : ${percent(result.recentScore)}.`,
    result.earlyErrors
      ? t`${result.earlyErrors} grosse${plural(result.earlyErrors)} erreur${plural(result.earlyErrors)} avant le 12e coup.`
      : '',
  ];
  const { deviation } = result || {};
  const habit =
    deviation &&
    t`${deviation.count} fois, tu as joué ${spoken(deviation.played.san)} ici (en rouge). La variante à apprendre joue ${spoken(deviation.expected.san)} : ${deviation.expected.note}`;
  const html = `
    <button class="main big" data-go="seance-ouverture-${id}">${t`Apprendre et réviser`}</button>
    <button class="wide" style="margin-top:8px" data-act="play">${t`La jouer contre l'ordinateur`}</button>
    <p style="margin-top:16px">${esc(idea)}</p>
    <p><strong>${t`Ensuite :`}</strong> ${esc(plan)}</p>
    ${personal ? `<h2>${t`Dans tes parties`}</h2><p>${personal.filter(Boolean).join(' ')}</p>` : ''}
    ${habit ? `<div class="card demo" style="margin-top:12px"><div class="bd" data-board></div><div><p>${esc(habit)}</p></div></div>` : ''}
    <h2>${t`Les variantes`}</h2>
    <div class="group">${lines
      .map(
        (line) => `
          <button class="row plain" data-go="variante-${line.id}">
            <span><strong>${esc(line.name)}</strong><small>${moveChips(line.moves)}</small></span>
            <span class="end">${levels([`ouv/${line.id}`])}</span>
          </button>`,
      )
      .join('')}</div>
    <p class="hint" style="margin-top:10px">${t`Touche une variante pour la dérouler, puis voir la suite. Trois réussites espacées de quelques jours et une variante est sue.`}</p>`;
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
 * Échiquier libre dans une page : il part d'une variante connue, ou d'une simple position, et continue avec
 * le moteur aussi loin qu'on veut. On peut y jouer les deux camps.
 * @param {object} options
 * @param {object[]} [options.moves] variante connue
 * @param {string} [options.fen] position de départ
 * @param {'w'|'b'} options.side camp de l'utilisateur
 * @param {string} [options.home] nom de cette variante, sur le bouton qui y ramène quand on l'a quittée
 * @param {() => boolean} [options.isFlipped] vu du côté des noirs
 * @param {(line: object) => void} [options.onDraw] appelé après chaque dessin
 * @param {object} [options.setup] autres réglages de createExploration
 */
export function lineViewer({
  moves = [],
  fen = START_FEN,
  side,
  home = '',
  isFlipped = () => side === 'b',
  onDraw = () => {},
  setup = {},
}) {
  let input = null;
  let element = null; // échiquier de la page, recréé à chaque ouverture
  let why = null; // explication du coup adverse, ouverte à la demande

  function prepare(board, steps, tools) {
    element = board;
    input = createMoveInput(board, {
      position: () => positionIn(line),
      side: () => (why ? null : turnIn(line)),
      own: () => (why ? null : ownIn(line)),
      onWait: () => line.takeHand(),
      onMove: (move) => playIn(line, move),
      redraw: draw,
    });
    pauseOnTouch(board, () => line);
    initSteps(steps, walk, () => !why && togglePlayIn(line));
    $('page').querySelector('.others').onclick = (event) => {
      input.reset();
      openFromPanel(line, event.target);
    };
    tools.onclick = (event) => {
      input.reset();
      runTool(line, event.target.closest('button')?.dataset.act);
    };
  }

  function walk(step) {
    input.reset();
    if (why) why.goTo(stepTo(step, why.index, why.count));
    else moveIn(line, step);
  }

  function draw() {
    const page = $('page');
    const board = page.querySelector('.demo .bd');
    if (!board || !line || !isCurrent(line)) return; // l'écran a changé pendant la recherche
    const [bar, steps, tools] = ['.chances', '.movebar', '.tools'].map((name) => page.querySelector(name));
    const help = page.querySelector('.demo [data-act=rival]');
    if (element !== board) prepare(board, steps, tools);
    tools.hidden = Boolean(why);
    if (why) {
      const { arrows, last, fen: shown, title, text } = why.step;
      drawChances(bar, shown);
      drawBoard({ element: board, fen: shown, last, arrows, flip: isFlipped() });
      page.querySelector('.mv').innerHTML =
        `${arrowLegend(arrows)}<strong>${esc(title)}</strong><br>${esc(text)}`;
      for (const name of ['.alert', '.others', '.more']) page.querySelector(name).innerHTML = '';
      drawSteps(steps, { noBack: why.isFirst, noForward: why.isLast, text });
      help.hidden = false;
      help.textContent = t`Fermer l’explication`;
      return;
    }
    const { index, status } = line;
    const known = knownIn(line);
    const last = line.steps[index - 1];
    const isTheirs = last?.by === 'line' && last.color !== side;
    help.hidden = !known || !isTheirs || status === 'line';
    help.textContent = t`Et son coup ?`;
    drawExploration(line, { board, bar, flip: isFlipped() });
    input.decorate();
    drawSteps(steps, stepsIn(line));
    drawTools(tools, line, { act: 'home', text: home });
    const radar = radarIn(line);
    page.querySelector('.alert').innerHTML = radarHtml(radar, draw);
    page.querySelector('.mv').innerHTML = textOf(last, isTheirs, radar.arrows);
    page.querySelector('.others').innerHTML = triesHtml(line);
    const { better } = describeExploration(line);
    page.querySelector('.more').innerHTML = better && `<p>${esc(better)}</p>`;
    onDraw(line);
  }

  /** Coups de la variante. Sur l'échiquier libre, ceux gardés de la dernière fois n'en sont pas une. */
  const knownIn = ({ known, isNeutral }) => (isNeutral ? 0 : known);

  function textOf(last, isTheirs, arrows) {
    const { index, isOver, isWaiting, computer } = line;
    const known = knownIn(line);
    if (known && !last && computer.length === 2)
      return t`Touche ⏯ pour dérouler les coups, ▶ pour aller un par un, ou joue toi-même.`;
    const { title, mark, color, text, note } = describeExploration(line);
    const isBeyond = known && last?.by === 'line' && !last.isGiven;
    const parts = [
      isBeyond && `<span class="tag">${t`La suite, avec les meilleurs coups`}</span><br>`,
      `<strong>${esc(title)}</strong>`,
      mark && `<span class="${color}">${mark}</span>`,
      esc(text),
      isTheirs && weaknessOf(last) && esc(weaknessOf(last)),
      last?.isGiven && last.isFound && `<strong class="good">${t`Bien joué, c’est le coup prévu.`}</strong>`,
      last?.isGiven &&
        index === known &&
        !isOver &&
        (computer ? t`Fin de la variante : la suite vient du moteur.` : t`Fin de la variante.`),
      (isWaiting || (last && (last.by !== 'line' || isOver || computer.length < 2))) &&
        note &&
        `<strong>${esc(note)}</strong>`,
      arrowLegend(arrows),
    ];
    return parts.filter(Boolean).join(' ');
  }

  /** « Et son coup ? » : ouvre ou ferme l'explication. La variante reste où elle était. */
  async function rival() {
    if (why) {
      why = null;
      draw();
      return;
    }
    const shown = line.index;
    const move = line.steps[shown - 1];
    const faced = facedIn(await repliesSeen(), move);
    if (why || line.index !== shown) return;
    const opened = createWhy({
      explain: explainRival,
      loading: t`Et son coup ?`,
      fen: move.after,
      last: move,
      move,
      faced,
      analyse: analysisOf,
      onChange: () => why === opened && draw(),
    });
    why = opened;
    draw();
  }

  // Une variante est une démonstration : l'ordinateur a les deux couleurs, jouer un coup reprend la sienne.
  const computer = moves.length ? 'wb' : undefined;
  const line = openExploration(fen, side, () => draw(), { moves, computer, ...setup });
  if (moves.length) loadRatings().then(draw);
  const html = `
    <div class="card demo">
      <div>
        <div class="chances" role="img" aria-label="${t`Chances de gagner`}"></div>
        <div class="bd"></div>
        <div class="movebar" role="group" aria-label="${t`Parcourir les coups`}"></div>
        <div class="tools"></div>
      </div>
      <div>
        <div class="alert"></div>
        <p class="mv"></p>
        <div class="others"></div>
        <div class="more"></div>
        <button class="wide" style="margin-top:12px" data-act="rival" hidden></button>
      </div>
    </div>`;
  return { html, draw, line, actions: { rival } };
}

/** @param {string} key « <ouverture>/<numéro de variante> » */
export function drawVariation(key) {
  const [id] = key.split('/');
  const line = OPENINGS[id] && linesOf(id).find((candidate) => candidate.id === key);
  if (!line) return null;
  const { name, side, plan } = OPENINGS[id];
  const viewer = lineViewer({ moves: line.moves, side, home: t`La variante` });
  return {
    html: `
      <p>${esc(name)}</p>
      <div style="margin-top:12px">${viewer.html}</div>
      <button class="main big" style="margin-top:16px" data-go="seance-ouverture-${id}">${t`Apprendre et réviser`}</button>
      <button class="wide" style="margin-top:8px" data-act="play">${t`La jouer contre l'ordinateur`}</button>
      <p style="margin-top:16px"><strong>${t`Le plan :`}</strong> ${esc(plan)}</p>`,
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
  const viewer = demo && lineViewer({ moves, fen: demo.fen, side: moves[0].color, home: t`L'exemple` });
  const html = `
    <p>${esc(goal)}</p>
    ${puzzles ? `<button class="main big" style="margin-top:12px" data-go="seance-lecon-${id}">${t`Faire une série d'exercices`}</button>` : ''}
    ${
      play
        ? `<button class="main big" style="margin-top:12px" data-act="play">${t`La jouer contre l'ordinateur`}</button>
      <p class="hint" style="margin-top:8px">${esc(play.goal)}</p>`
        : ''
    }
    <h2>${t`Ce qu'il faut regarder`}</h2>
    <ol>${method.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
    ${viewer ? `<h2>${t`L'exemple`}</h2>${viewer.html}` : ''}`;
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
