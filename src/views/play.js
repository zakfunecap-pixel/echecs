// Écran « Jouer » : partie contre l'ordinateur, libre, depuis une ouverture ou depuis une position.
import { player } from '../data/player.js';
import { sentence } from '../chess/why.js';
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawChances } from '../bar.js';
import { drawBoard } from '../board.js';
import { fromUci, gradeMove, START_FEN } from '../chess/analysis.js';
import { search } from '../chess/engine.js';
import { analysisOf } from '../chess/evaluations.js';
import { positionKey } from '../chess/openings.js';
import { adjust, EXERCISE_LEVEL, hintMove, levelFor, MAX_LEVEL, opponentMove } from '../chess/opponent.js';
import { CHARACTERS, RULES } from '../chess/characters.js';
import { mainRating } from '../chess/pace.js';
import { saveTrainingGame } from '../data/collection.js';
import { recordReview } from '../data/progress.js';
import { storage } from '../data/storage.js';
import { $, moveChip, gameRows, openRow, pressOnly } from '../dom.js';
import { isFun, react, reactToGrade } from '../fun.js';
import { drawSteps, initSteps, stepTo } from '../steps.js';
import { createMoveInput } from '../moveInput.js';
import { t } from '../i18n.js';
import { repliesSeen } from '../insights.js';
import { nudgeHtml, radarHtml, radarOf } from '../radar.js';
import { byDate, on, state, trainingGames } from '../state.js';
import { spoken } from '../chess/words.js';
import { drawClock, seatHtml } from './seats.js';
import { createOverlay, ownIn, playIn, positionIn, turnIn } from './explorer.js';

const HOLDABLE = 250; // centièmes de pion : au-delà, la défense a échoué
const MIN_THINKING = 450; // ms, pour que la réponse ne paraisse pas instantanée
const COUNTED_PLIES = 20; // une partie plus courte, sauf mat, ne change pas le niveau
const CLOCKS = [0, 3, 5, 10]; // minutes par joueur ; 0 : sans pendule
const TICK = 100; // ms
const FAMILIAR = 0.85; // part des premiers coups repris des vrais adversaires

/**
 * Partie en cours, ou null :
 *   chess, start (FEN de départ), side (camp de l'utilisateur), level, name
 *   book      coups de l'ouverture suivie, en SAN, ou null
 *   result    { outcome, reason } une fois finie
 *   exercise  { id, target: 'win'|'draw', hold } pour un exercice : objectif à atteindre, ou null
 *   isHelped  un coup a été annulé ou un indice demandé
 *   previous  réglage d'avant la fin de partie, pour revenir en arrière si l'on annule le dernier coup
 *   saved     partie enregistrée, prête à être analysée
 *   rival     personnage choisi, voir chess/characters.js, ou '' ; rule : sorte de partie, voir RULES
 *   clock     { base, w, b } : temps de départ et temps restants, en ms ; null sans pendule
 *   times     avec une pendule, temps restant (en secondes) de celui qui vient de jouer, coup par coup
 */
let table = null;
let strength = null; // { level, auto, losses } une fois réglé, sinon déduit du classement
let token = 0; // change à chaque action : une réponse du moteur devenue inutile est ignorée
let note = '';
let arrow = null;
let back = 0; // coups remontés avec ◀
let revealed = ''; // position dont la menace a été demandée
let minutes = 0; // pendule choisie pour la prochaine partie
let rival = ''; // personnage choisi pour la prochaine partie, '' pour « À mon niveau »
let rule = 'normale';
let aside = null; // partie laissée en plan pour en commencer une autre, voir setAside

/** Niveau équivalent au classement de l'utilisateur, ou null s'il est inconnu. */
function ownLevel() {
  const rating = mainRating();
  return rating ? levelFor(rating) : null;
}

/** Réglage actuel. Au départ : un cran au-dessus de l'utilisateur, pour que ce soit un peu dur. */
const currentStrength = () =>
  strength || { level: Math.min(MAX_LEVEL, (ownLevel() ?? 7) + 1), auto: true, losses: 0 };

function setStrength(change) {
  strength = { ...currentStrength(), ...change };
  storage.set('force', strength);
}

const isMyTurn = () => table && !table.result && table.chess.turn() === table.side;

// ---------- Début, reprise, sauvegarde ----------

function createTable({
  fen = START_FEN,
  side,
  level: chosen,
  book = null,
  name = '',
  exercise = null,
  isHelped = false,
  rival: character = '',
  rule: kind = 'normale',
  clock = null,
  times = [],
  ucis = [],
}) {
  const chess = new Chess(fen);
  for (const uci of ucis) chess.move(fromUci(uci));
  return {
    chess,
    start: fen,
    side,
    level: chosen ?? CHARACTERS[character]?.level ?? (exercise ? EXERCISE_LEVEL : currentStrength().level),
    rival: CHARACTERS[character] ? character : '',
    rule: RULES[kind] ? kind : 'normale',
    book,
    name,
    exercise,
    isHelped,
    clock: clock && { ...clock },
    times: [...times],
    result: null,
    saved: null,
    previous: null,
  };
}

/** La partie en cours est-elle partie de cette même position, avec au moins un coup joué ? */
async function isUnderWay({ fen, side, rule: kind }) {
  const game = fen && !kind && (table ? unfinished() : await storage.get('jeu'));
  return Boolean(game && game.fen === fen && game.side === side && game.ucis?.length);
}

/** Commence une partie et ouvre l'écran de jeu. Sans niveau imposé, le réglage de l'utilisateur sert. */
export async function startTraining(options) {
  stopBackground();
  if (await isUnderWay(options)) {
    location.hash = 'jouer-position'; // la même position, commencée puis quittée : on la reprend où elle en était
    return;
  }
  await setAside();
  back = 0;
  table = createTable(options);
  clearHints();
  save();
  // Depuis une leçon ou une partie, le bouton retour doit y ramener.
  location.hash = (options.fen && !options.rule) || options.book ? 'jouer-position' : 'jouer';
  show();
  scrollTo(0, 0); // on a pu descendre dans les réglages
  opponentTurn();
}

/** Affiche l'écran, en reprenant la partie laissée en cours s'il y en a une. */
export async function openPlay() {
  drawHistory();
  aside ||= await storage.get('jeuDeCote');
  if (!table) {
    const stored = await storage.get('jeu');
    if (stored && !table) {
      try {
        back = 0;
        table = createTable({ ...stored, level: stored.force });
        opponentTurn();
      } catch {
        table = null; // sauvegarde illisible : on repart de l'écran de réglage
      }
    }
  }
  show();
}

/** De quoi reprendre la partie en cours, ou null si elle est finie. */
function unfinished() {
  if (!table || table.result) return null;
  const { chess, start, side, level, book, name, exercise, isHelped, clock, times } = table;
  return {
    rival: table.rival,
    rule: table.rule,
    clock,
    times,
    fen: start,
    side,
    force: level,
    book,
    name,
    exercise,
    isHelped,
    ucis: chess.history({ verbose: true }).map((m) => m.lan),
  };
}

const computerName = () => CHARACTERS[table.rival]?.name || t`Ordinateur (niveau ${table.level})`;

const save = () => storage.set('jeu', unfinished());

/** Commencer autre chose n'efface pas une vraie partie en cours : la dernière attend de côté. */
async function setAside() {
  const game = table ? unfinished() : await storage.get('jeu');
  if (!game || game.exercise || !(game.ucis?.length > 1)) return;
  aside = game;
  await storage.set('jeuDeCote', aside);
}

/** Reprend la partie mise de côté. Celle qui était à l'écran prend sa place, si elle n'est pas finie. */
async function resume() {
  const game = aside;
  aside = null;
  await setAside();
  if (!aside) storage.set('jeuDeCote', null);
  clearHints();
  back = 0;
  table = createTable({ ...game, level: game.force });
  save();
  show();
  opponentTurn();
}

// ---------- Pendule ----------

let ticking = 0;
let lastTick = 0;

const freshClock = (base) => (base ? { base, w: base, b: base } : null);

/** Elle part après le premier coup de chacun, et s'arrête dès que la partie n'est plus à l'écran. */
const isClockRunning = () =>
  Boolean(table?.clock) &&
  !table.result &&
  table.times.length > 1 &&
  state.view === 'play' &&
  !document.hidden &&
  !free.isOpen;

function startClock() {
  clearInterval(ticking);
  if (!table?.clock || table.result) return;
  lastTick = Date.now();
  ticking = setInterval(tick, TICK);
}

function tick() {
  if (!table?.clock || table.result) return clearInterval(ticking);
  const now = Date.now();
  const spent = Math.min(1000, now - lastTick); // l'appli a pu être figée en arrière-plan
  lastTick = now;
  if (!isClockRunning()) return;
  const { clock, chess } = table;
  const color = chess.turn();
  clock[color] = Math.max(0, clock[color] - spent);
  drawClocks();
  if (!clock[color]) runOut(color);
}

function drawClocks() {
  const { clock, chess, side } = table;
  if (!clock) return;
  for (const [id, color] of [
    ['pSelf', side],
    ['pRival', side === 'w' ? 'b' : 'w'],
  ])
    drawClock($(id), clock[color] / 1000, isClockRunning() && chess.turn() === color);
}

/** Temps écoulé : perdu, sauf si l'autre n'a plus que son roi. */
function runOut(color) {
  const winner = color === 'w' ? 'b' : 'w';
  const men = table.chess
    .board()
    .flat()
    .filter((piece) => piece?.color === winner);
  finish(men.length === 1 ? 'draw' : color === table.side ? 'loss' : 'win', 'temps');
}

/** Note le temps de celui qui vient de jouer, pour l'analyse. */
function stamp(color) {
  if (table.clock) table.times.push(table.clock[color] / 1000);
}

/** Après un coup annulé, chacun retrouve le temps qu'il avait. */
function rewindClock() {
  const { clock, chess, times } = table;
  if (!clock) return;
  times.length = chess.history().length;
  clock.w = clock.b = clock.base;
  times.forEach((seconds, i) => (clock[i % 2 ? 'b' : 'w'] = seconds * 1000));
  startClock();
}

/** ms de réflexion de l'ordinateur : avec une pendule, il prend son temps, sans jamais le perdre bêtement. */
function thinkingTime() {
  const { clock, side, times } = table;
  if (!clock) return MIN_THINKING;
  const left = clock[side === 'w' ? 'b' : 'w'];
  if (times.length < 8 || left < clock.base / 10) return MIN_THINKING;
  return (clock.base / 100) * (0.3 + 1.5 * Math.random());
}

function clearHints() {
  token++;
  free.close();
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

/** Début de partie joué comme un vrai adversaire de l'utilisateur, ou undefined hors de ces positions. */
async function familiarMove() {
  const { chess, start, exercise } = table;
  if (start !== START_FEN || exercise || Math.random() > FAMILIAR) return undefined;
  const fen = chess.fen();
  const moves = (await repliesSeen()).get(positionKey(fen)) || [];
  return moves[Math.floor(Math.random() * moves.length)];
}

async function opponentTurn() {
  if (checkEnd() || isMyTurn()) return;
  const my = ++token;
  const { chess } = table;
  draw();
  try {
    const pause = new Promise((resolve) => setTimeout(resolve, thinkingTime()));
    const move =
      bookMove() ||
      (await familiarMove()) ||
      fromUci(await opponentMove(chess.fen(), table.level, { style: CHARACTERS[table.rival]?.style }));
    await pause;
    if (my !== token) return;
    chess.move(move);
    stamp(chess.turn() === 'w' ? 'b' : 'w');
    back = 0;
    save();
    if (!checkEnd()) draw();
  } catch (error) {
    if (my !== token) return;
    note = t`L'ordinateur ne répond pas (${error.message}).`;
    draw();
  }
}

function playMove(move) {
  const expected = bookMove();
  back = 0;
  const played = table.chess.move(move);
  const { san } = played;
  stamp(played.color);
  clearHints();
  if (expected && san !== expected) {
    note = t`Dans l'ouverture conseillée, le coup est ${spoken(expected)}. Tu peux annuler, ou continuer librement.`;
  } else if (expected && !bookMove()) {
    note = t`Ouverture terminée. À toi de jouer la suite !`;
  }
  save();
  draw();
  checkHold();
  opponentTurn();
  tease(played);
}

/** Pique après une faute. Le moteur ne passe qu'après l'adversaire : la partie n'attend pas. */
async function tease(move) {
  if (!isFun() || table.result) return;
  const { chess } = table;
  const count = chess.history().length;
  try {
    const { kind } = gradeMove(
      { ...move, uci: move.lan, n: +move.before.split(' ')[5], mine: true },
      await analysisOf(move.before),
      await analysisOf(move.after),
    );
    // Trop tard si la partie est finie ou si un autre coup a été joué.
    const isCurrent = table?.chess === chess && !table.result;
    const isLate = chess.history().length < count || chess.history().length > count + 1;
    if (isCurrent && !isLate && kind !== 'best') reactToGrade(kind);
  } catch {
    // le moteur ne répond pas : pas de pique
  }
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
  if ((isMyMove ? score : -score) > -HOLDABLE) finish('draw', t`position tenue`);
}

function undo() {
  const { chess, side } = table;
  clearHints();
  if (table.previous) setStrength(table.previous); // la partie n'est plus finie
  table.result = table.saved = table.previous = null;
  table.isHelped = true;
  back = 0;
  if (chess.turn() === side) chess.undo(); // la réponse de l'ordinateur
  chess.undo();
  rewindClock();
  save();
  draw();
  opponentTurn();
}

async function showHint() {
  const my = token;
  const { chess } = table;
  const expected = bookMove();
  $('pHint').disabled = true;
  table.isHelped = true;
  save();
  try {
    const move = new Chess(chess.fen()).move(expected || fromUci(await hintMove(chess.fen())));
    if (my !== token) return;
    back = 0;
    arrow = { from: move.from, to: move.to };
    note = sentence(move, chess.history({ verbose: true }).at(-1));
  } catch {
    note = t`L'indice n'a pas pu être calculé.`;
  }
  draw();
}

// ---------- Fin de partie ----------

/** Fins gardées sous forme de code, à dire dans la langue de l'appli. */
const REASON = {
  mat: t`mat`,
  abandon: t`abandon`,
  pat: t`pat`,
  temps: t`temps écoulé`,
  promotion: t`pion arrivé au bout`,
};

function drawReason(chess) {
  if (chess.isStalemate()) return 'pat';
  if (chess.isThreefoldRepetition()) return t`répétition`;
  if (chess.isInsufficientMaterial()) return t`matériel insuffisant`;
  return t`règle des 50 coups`;
}

function checkEnd() {
  const { chess, side, result } = table;
  if (result) return true;
  const last = chess.history({ verbose: true }).at(-1);
  if (table.rule === 'pions' && last?.promotion) finish(last.color === side ? 'win' : 'loss', 'promotion');
  else if (chess.isCheckmate()) finish(chess.turn() === side ? 'loss' : 'win', 'mat');
  else if (chess.isGameOver()) finish('draw', drawReason(chess));
  return Boolean(table.result);
}

function finish(outcome, reason) {
  clearHints();
  table.result = { outcome, reason };
  if (table.chess.history().length > 1) table.saved = toGame(outcome, reason);
  if (table.saved) saveTrainingGame(table.saved);
  const { exercise } = table;
  if (!exercise) note = adjustLevel(outcome, reason);
  if (exercise) {
    const isReached = outcome === 'win' || (exercise.target === 'draw' && outcome === 'draw');
    recordReview(exercise.id, isReached);
    note = isReached
      ? t`Objectif atteint, bravo !`
      : t`Pas encore. Rejoue la même position : c’est en recommençant que ça rentre.`;
  }
  save();
  react(outcome);
  draw();
}

/** Fait suivre le niveau, et dit ce qui change pour la prochaine partie. */
function adjustLevel(outcome, reason) {
  const { chess, start, isHelped } = table;
  const before = { ...currentStrength(), level: table.level };
  const counts =
    start === START_FEN && (['mat', 'temps'].includes(reason) || chess.history().length >= COUNTED_PLIES);
  if (!before.auto || !counts || table.rival) return '';
  const after = adjust(before, outcome, isHelped);
  table.previous = before;
  setStrength(after);
  if (after.level > before.level) return t`Bien joué ! La prochaine partie sera au niveau ${after.level}.`;
  if (after.level < before.level) return t`Deux défaites de suite : je redescends au niveau ${after.level}.`;
  if (outcome === 'win' && isHelped) return t`Gagné, mais avec de l’aide : le niveau ne change pas.`;
  return outcome === 'win' ? t`Bravo, tu bats le niveau maximum !` : '';
}

/** « 04:58.5 », comme chess.com l'écrit. */
const clockOf = (seconds) => {
  const tenths = Math.floor(seconds * 10);
  const [minutes, rest] = [Math.floor(tenths / 600), (tenths % 600) / 10];
  return `${String(minutes).padStart(2, '0')}:${rest.toFixed(1).padStart(4, '0')}`;
};

/** Donne à la partie la même forme qu'une partie chess.com, pour l'analyser avec le même écran. */
function toGame(outcome, reason) {
  const { chess: played, start, side, name, times } = table;
  // Une copie, avec le temps restant après chaque coup : c'est ce que lit l'analyse.
  const chess = new Chess(start);
  played.history({ verbose: true }).forEach((move, i) => {
    chess.move(move.san);
    if (times[i] != null) chess.setComment(`[%clk 0:${clockOf(times[i])}]`);
  });
  const computer = computerName();
  const [white, black] = side === 'w' ? [player(), computer] : [computer, player()];
  const whiteWins = (outcome === 'win') === (side === 'w');
  chess.setHeader('White', white);
  chess.setHeader('Black', black);
  chess.setHeader('Result', outcome === 'draw' ? '1/2-1/2' : whiteWins ? '1-0' : '0-1');
  return {
    id: `ordi-${Date.now()}`,
    pgn: chess.pgn(),
    rival: table.rival,
    url: '',
    end: Date.now(),
    side,
    outcome,
    reason,
    opening: name || t`Partie libre`,
    tc: t`Entraînement`,
    inc: 0,
    white,
    black,
    wr: '',
    br: '',
    opp: computer,
    oppElo: '',
    me: player(),
  };
}

// ---------- Affichage ----------

const input = createMoveInput($('pBoard'), {
  position: () => (free.isOpen ? positionIn(free.current) : new Chess(table.shown)),
  side: () => {
    if (!table) return null;
    if (free.isOpen) return turnIn(free.current);
    if (isMyTurn() && !back) return table.side;
    // Partie finie, ou coup d'avant affiché : on y essaie ce qu'on veut, sans toucher à la partie.
    return table.result || back ? table.shown.split(' ')[1] : null;
  },
  own: () => (free.isOpen ? ownIn(free.current) : null),
  onWait: () => free.current.takeHand(),
  onMove: (move) => {
    if (free.isOpen) playIn(free.current, move);
    else if (isMyTurn() && !back) playMove(move);
    else playIn(explore(), move);
  },
  redraw: () => draw(),
});

// Échiquier libre par-dessus la partie : elle attend, intacte.
const free = createOverlay(
  { board: $('pBoard'), bar: $('pBar'), steps: $('pSteps'), panel: $('pFree'), tools: $('pTools') },
  { quit: () => (table.result ? t`Revenir à la partie` : t`Revenir jouer`), redraw: () => draw() },
);

/** Ouvre l'échiquier libre sur la position affichée. Avec l'avis du moteur, la partie compte comme aidée. */
function explore() {
  const { chess, start, side } = table;
  if (!table.result && !table.isHelped) {
    table.isHelped = true;
    save();
  }
  const moves = chess.history({ verbose: true });
  return free.open({ fen: start, side, moves, past: moves.length, index: moves.length - back });
}

/** Le moteur peut-il montrer la suite de la position en cours ? */
const canContinue = () => !table.chess.isGameOver() && Boolean(table.result || isMyTurn());

function show() {
  $('setup').hidden = Boolean(table);
  $('table').hidden = !table;
  $('sResume').hidden = $('pResume').hidden = !aside;
  // Pendant une partie, le bas de l'écran est aux boutons du jeu ; « ‹ » ramène à l'accueil, la partie attend.
  const isTab = location.hash === '#jouer';
  $('tabs').hidden = Boolean(table) || !isTab;
  $('back').hidden = !table && isTab;
  $('settings').hidden = Boolean(table) || !isTab;
  // Une sorte de partie se lit dans le titre : une ligne de moins au-dessus de l'échiquier.
  if (table && table.rule !== 'normale') $('title').textContent = table.name;
  else if (isTab) $('title').textContent = t`Jouer`;
  if (!table) {
    drawHistory();
    drawSetup();
  }
  startClock();
  draw();
}

/** Niveau par rapport à celui de l'utilisateur, estimé d'après son classement. */
function describeLevel(level) {
  const own = ownLevel();
  if (own == null) return '';
  const gap = level - own;
  if (gap <= -3) return t`Bien plus facile que tes adversaires`;
  if (gap < 0) return t`Un peu plus facile que tes adversaires`;
  if (!gap) return t`Comme tes adversaires`;
  if (gap <= 2) return t`Un peu plus dur que tes adversaires`;
  return gap < 7 ? t`Plus dur que tes adversaires` : t`Très dur`;
}

const stepper = (level) => `
  <button data-step="-1" aria-label="${t`Baisser le niveau`}"${level === 1 ? ' disabled' : ''}>−</button>
  <span><strong>${t`Niveau ${level} sur ${MAX_LEVEL}`}</strong><small>${describeLevel(level)}</small></span>
  <button data-step="1" aria-label="${t`Augmenter le niveau`}"${level === MAX_LEVEL ? ' disabled' : ''}>+</button>`;

function drawSetup() {
  const { level, auto } = currentStrength();
  const own = { name: t`À mon niveau`, face: '🎯', color: '#cfe6bd', text: t`Il s’adapte à toi` };
  $('sWho').innerHTML = Object.entries({ '': own, ...CHARACTERS })
    .map(([key, { name, face, color, text, level: strong }]) => {
      const wins = [...trainingGames.values()].filter(
        (game) => key && game.rival === key && game.outcome === 'win',
      );
      return `
        <button data-rival="${key}" aria-pressed="${key === rival}">
          <span class="face" style="background:${color}">${face}</span>
          <strong>${name}</strong>
          <small>${strong ? t`Niveau ${strong}` : text}${wins.length ? ' · ✓' : ''}</small>
        </button>`;
    })
    .join('');
  $('sMine').hidden = Boolean(rival);
  $('sRule').innerHTML = Object.entries(RULES)
    .map(([key, { name }]) => `<button data-rule="${key}" aria-pressed="${key === rule}">${name}</button>`)
    .join('');
  $('sWhoText').textContent = CHARACTERS[rival]?.text || '';
  $('sRuleText').textContent = RULES[rule].text;
  $('sLevel').innerHTML = stepper(level);
  $('sAuto').setAttribute('aria-checked', auto);
  $('sClock').innerHTML = CLOCKS.map(
    (value) =>
      `<button data-minutes="${value}" aria-pressed="${value === minutes}">${value ? t`${value} min` : t`Sans`}</button>`,
  ).join('');
}

/** Change le niveau, tout de suite si une partie est en cours. */
function changeLevel(event) {
  const step = +event.target.closest('button')?.dataset.step;
  if (!step) return;
  const level = (table?.level ?? currentStrength().level) + step;
  setStrength({ level, losses: 0 });
  if (table) {
    table.level = level;
    table.previous = null;
    save();
    draw();
  } else drawSetup();
}

function statusText() {
  const { result, chess } = table;
  if (result) {
    const titles = { win: t`Gagné`, loss: t`Perdu`, draw: t`Partie nulle` };
    return `${titles[result.outcome]} : ${REASON[result.reason] || result.reason}.`;
  }
  if (!isMyTurn()) return t`L'ordinateur réfléchit…`;
  return chess.isCheck() ? t`Échec ! À toi de jouer.` : t`À toi de jouer.`;
}

function draw() {
  if (!table || state.view !== 'play') return;
  const { chess, side, name, rule, result, saved } = table;
  const history = chess.history({ verbose: true });
  const last = history[history.length - back - 1];
  const fen = back ? history[history.length - back].before : chess.fen();
  table.shown = fen;
  $('pSide').hidden = free.isOpen;
  $('pFree').hidden = !free.isOpen;
  if (free.isOpen) {
    free.draw();
    input.decorate();
    return;
  }
  drawChances($('pBar'), fen);
  const hints = arrow && !back ? [arrow] : [];
  const radar = radarOf(fen, side, hints);
  // Pendant la partie, l'alerte prévient sans rien montrer : à l'utilisateur de chercher.
  const isSecret = !result && !back && revealed !== fen;
  $('pDanger').hidden = !radar.dangers.length;
  $('pDanger').innerHTML = isSecret ? nudgeHtml() : radarHtml(radar, draw);
  const computer = side === 'w' ? 'b' : 'w';
  const seat = (color) => ({
    color,
    start: table.start,
    fen,
    seconds: table.clock && table.clock[color] / 1000,
  });
  $('pRival').innerHTML = seatHtml({
    ...seat(computer),
    name: computerName(),
    isComputer: true,
    face: CHARACTERS[table.rival]?.face,
  });
  $('pSelf').innerHTML = seatHtml({ ...seat(side), name: player() });
  drawClocks();
  drawBoard({
    element: $('pBoard'),
    isQuick: Boolean(table.clock), // la pendule tourne pendant que la pièce glisse
    fen,
    last,
    arrows: isSecret ? hints : radar.arrows,
    flip: side === 'b',
  });
  input.decorate();
  drawSteps($('pSteps'), {
    noBack: back === history.length,
    noForward: !back,
    canPlay: Boolean(back) || canContinue(),
  });
  $('pNow').hidden = !back;

  $('pState').textContent = statusText();
  $('pNote').textContent = note;
  $('pNote').hidden = !note;
  $('pInfo').textContent = name;
  $('pInfo').hidden = !name || rule !== 'normale';

  $('pMoves').innerHTML = history
    .map((move, i) => {
      const number = move.before.split(' ')[5];
      const prefix = move.color === 'w' ? `${number}. ` : i ? '' : `${number}… `;
      return prefix + moveChip(move);
    })
    .join(' ');
  $('pUndo').disabled = !history.some((move) => move.color === side);
  $('pHint').hidden = Boolean(result);
  $('pHint').disabled = !isMyTurn();
  $('pResign').hidden = Boolean(result);
  $('pReview').hidden = !saved;
  $('pTry').disabled = !result && !isMyTurn();
  $('pAgain').hidden = !result || !table.exercise;
  $('pRematch').hidden = !result || Boolean(table.exercise);
  $('pLevel').hidden = Boolean(table.exercise || table.rival);
  $('pLevel').innerHTML = stepper(table.level);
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
    button.lastElementChild.textContent = t`Abandonner`;
  };
  if (button.dataset.sure) {
    reset();
    finish('loss', 'abandon');
    return;
  }
  button.dataset.sure = 'oui';
  button.lastElementChild.textContent = t`Confirmer l'abandon`;
  setTimeout(reset, 4000);
}

/** Ce qu'une sorte de partie change au départ. */
function startOf(kind, side) {
  const { start, name } = RULES[kind];
  return start ? { fen: start(side), rule: kind, name } : {};
}

export async function initPlayView() {
  $('sSide').onclick = (event) => {
    const button = event.target.closest('button');
    if (button) pressOnly($('sSide'), button);
  };
  $('sLevel').onclick = $('pLevel').onclick = changeLevel;
  $('sAuto').onclick = () => {
    setStrength({ auto: !currentStrength().auto });
    drawSetup();
  };
  on('games', () => {
    if (state.view === 'play' && !table) drawSetup();
  });
  $('sGo').onclick = () => {
    const side = ['w', 'b', Math.random() < 0.5 ? 'w' : 'b'][
      +$('sSide').querySelector('[aria-pressed=true]').dataset.i
    ];
    startTraining({ side, rival, ...startOf(rule, side), clock: freshClock(minutes * 60_000) });
  };
  $('sWho').onclick = $('sRule').onclick = (event) => {
    const { rival: chosen, rule: kind } = event.target.closest('button')?.dataset || {};
    if (chosen === undefined && !kind) return;
    rival = chosen ?? rival;
    rule = kind || rule;
    storage.set('adversaire', { rival, rule });
    const { scrollLeft } = $('sWho');
    drawSetup();
    $('sWho').scrollLeft = scrollLeft;
  };
  $('sClock').onclick = (event) => {
    const { minutes: chosen } = event.target.closest('button')?.dataset || {};
    if (chosen == null) return;
    minutes = +chosen;
    storage.set('pendule', minutes);
    drawSetup();
  };
  $('oRows').onclick = openRow;
  const browse = (step) => {
    const count = table.chess.history().length;
    input.reset();
    if (free.isOpen) return free.step(step);
    back = count - stepTo(step, count - back, count);
    draw();
  };
  initSteps($('pSteps'), browse, () => {
    if (free.isOpen) return free.togglePlay();
    if (back || !canContinue()) return false;
    explore().demonstrate(); // l'ordinateur continue pour les deux camps, sans toucher à la partie
    return true;
  });
  $('pTry').onclick = () => {
    explore();
    draw();
  };
  $('pNow').onclick = () => browse('last');
  $('pUndo').onclick = undo;
  $('pHint').onclick = showHint;
  $('pDanger').onclick = () => {
    if (revealed === table.shown || table.result || back) return;
    revealed = table.shown;
    table.isHelped = true;
    save();
    draw();
  };
  $('pResign').onclick = resign;
  $('pAgain').onclick = () => {
    const { start, side, level, name, exercise } = table;
    startTraining({ fen: start, side, level, name, exercise });
  };
  // Une revanche se joue avec l'autre couleur, sauf si l'on travaille une ouverture ou une position.
  $('pRematch').onclick = () => {
    const { start, side, name, book, clock } = table;
    const { rival: character, rule: kind } = table;
    const isPlain = (start === START_FEN && !book) || kind !== 'normale';
    const next = side === 'w' ? 'b' : 'w';
    startTraining({
      rival: character,
      ...(kind === 'normale' ? start !== START_FEN && { fen: start } : startOf(kind, next)),
      ...(book && { book }),
      side: isPlain ? next : side,
      ...(kind === 'normale' && { name }),
      clock: freshClock(clock?.base),
    });
  };
  $('pReview').onclick = () => (location.hash = `g-${table.saved.id}`);
  $('sResume').onclick = $('pResume').onclick = resume;
  $('pNew').onclick = async () => {
    await setAside();
    clearHints();
    table = null;
    await save();
    show();
  };

  minutes = (await storage.get('pendule')) || 0;
  const chosen = (await storage.get('adversaire')) || {};
  if (CHARACTERS[chosen.rival]) rival = chosen.rival;
  if (RULES[chosen.rule]) rule = chosen.rule;
  strength = (await storage.get('force')) || null;
  drawSetup();
}
