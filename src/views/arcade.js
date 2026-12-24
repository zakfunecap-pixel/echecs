// Mini-jeux : le menu, et le cadre commun à tous (départ, pendule, score, record, fin).
//
// Un jeu est un objet de src/games/ :
//   { id, icon, name, short (menu), rule (écran de départ), isEndless?, isTimed?, menu?(saved), start(ctx, option) }
// start() rend { tap(case), act(bouton), position(), side(), move(coup) }, tous facultatifs. `ctx` : voir createContext.
//
// Records gardés sous la clé « jeux » : { <jeu>: { best, count, … } }.
import { Chess } from '../../vendor/chess.js';
import { stopBackground } from '../background.js';
import { drawBoard } from '../board.js';
import { START_FEN } from '../chess/analysis.js';
import { samplePositions } from '../chess/problems.js';
import { recordActivity } from '../data/activity.js';
import { storage } from '../data/storage.js';
import { $, dockButton, icon } from '../dom.js';
import { react } from '../fun.js';
import hanging from '../games/hanging.js';
import legend from '../games/legend.js';
import { LEGENDS } from '../games/legendGames.js';
import memory from '../games/memory.js';
import squares from '../games/squares.js';
import stars from '../games/stars.js';
import verdict from '../games/verdict.js';
import { t } from '../i18n.js';
import { createMoveInput } from '../moveInput.js';
import { state } from '../state.js';
import { bestScore } from './rush.js';
import { lineViewer } from './learn.js';
import { subnav } from './subnav.js';
import { parseLine } from '../chess/openings.js';

const GAMES = [hanging, stars, legend, verdict, memory, squares];
const SAMPLE = 60; // positions de Lichess, quand le joueur n'a pas encore de parties

let current = null; // { game, play, ctx, isOver }
let token = 0; // change à chaque départ et à chaque sortie : ce qui arrive en retard est ignoré

const recordsOf = async () => (await storage.get('jeux')) || {};

// ---------- Menu ----------

export async function drawGames() {
  const saved = await recordsOf();
  const scores = {
    eclair: await bestScore(),
    survie: await bestScore('survie'),
  };
  const tile = (go, symbol, name, text, score) => `
    <button class="tile game" data-go="${go}">
      <span class="badge">${icon(symbol)}</span>
      <strong>${name}</strong>
      <small>${text}</small>
      <span class="best">${score}</span>
    </button>`;
  const labelOf = ({ id, isEndless }) => {
    const { best, done } = saved[id] || {};
    if (id === 'legende') return t`${Object.keys(done || {}).length} sur ${LEGENDS.length}`;
    if (!best) return t`À découvrir`;
    return isEndless ? t`Étape ${best + 1}` : t`Record : ${best}`;
  };
  return `
    ${subnav('problemes', 'jeux')}
    <div class="tiles">
      ${GAMES.map((game) => tile(`jeu-${game.id}`, game.icon, game.name, game.short, labelOf(game))).join('')}
      ${tile('eclair', 'bolt', t`Série éclair`, t`Trois minutes de tactique`, t`Record : ${scores.eclair}`)}
      ${tile('eclair-survie', 'heart', t`Survie`, t`Sans pendule, une seule vie`, t`Record : ${scores.survie}`)}
      ${tile('seance-gaffe', 'shield', t`Coup sûr ou gaffe`, t`Repérer le danger avant de jouer`, '')}
      ${tile('seance-menaces', 'eye', t`Menaces cachées`, t`Vois le coup venir avant qu’il tombe`, '')}
    </div>`;
}

/** Une partie célèbre, coup par coup, avec l'échiquier libre pour essayer autre chose. */
export function drawLegend(id) {
  const legendGame = LEGENDS.find((candidate) => candidate.id === id);
  if (!legendGame) return null;
  const { name, who, year, side, moves, story } = legendGame;
  const viewer = lineViewer({ moves: parseLine(moves), side, home: t`La partie` });
  return {
    title: name,
    html: `
      <p dir="auto">${who}, ${year}</p>
      <div style="margin-top:12px">${viewer.html}</div>
      <p style="margin-top:16px">${story}</p>
      <button class="main big" style="margin-top:16px" data-go="jeu-legende-${id}">${t`Trouver les coups`}</button>`,
    draw: viewer.draw,
    actions: viewer.actions,
  };
}

// ---------- Cadre ----------

export function closeArcade() {
  token++;
  if (current) clearInterval(current.ctx.ticking);
  current = null;
}

/** @param {string} key « prise », « legende », « legende-opera »… @returns {Promise<string>} titre, '' si inconnu */
export async function openArcade(key) {
  stopBackground();
  closeArcade();
  const my = token;
  const [id, option] =
    key.split('-').length > 1 ? [key.split('-')[0], key.slice(key.indexOf('-') + 1)] : [key];
  const game = GAMES.find((candidate) => candidate.id === id);
  if (!game) return '';
  const saved = (await recordsOf())[id] || {};
  if (my !== token) return game.name;
  if (option) {
    if (id === 'legende' && !LEGENDS.some((candidate) => candidate.id === option)) return '';
    begin(game, option);
  } else if ((saved.count || saved.best) && !game.isTimed && !game.menu)
    begin(game); // la règle est connue
  else drawIntro(game, saved);
  return game.name;
}

function hideBoard() {
  $('aBoard').hidden = $('aBar').hidden = true;
}

function drawIntro(game, saved) {
  hideBoard();
  const best = saved.best || 0;
  $('aPanel').innerHTML = `
    <div class="hero plain">
      <span class="badge big">${icon(game.icon)}</span>
      <h2>${game.name}</h2>
      <p>${game.rule}</p>
      ${best && !game.isEndless ? `<span class="tag" style="margin-top:12px">${t`Record : ${best}`}</span>` : ''}
    </div>
    ${game.menu ? `<h2 style="margin-top:20px">${t`Choisis ta partie`}</h2>${game.menu(saved)}` : ''}`;
  $('aButtons').innerHTML = game.menu ? '' : dockButton('begin', t`C'est parti`, 'main');
  current = { game, saved, play: null, ctx: {} };
}

async function begin(game, option) {
  closeArcade();
  const my = token;
  const saved = (await recordsOf())[game.id] || {};
  if (my !== token) return;
  const ctx = createContext(game, saved, my);
  current = { game, option, ctx, play: null };
  $('aBoard').hidden = $('aBar').hidden = false;
  $('aPanel').innerHTML = $('aButtons').innerHTML = $('aBar').innerHTML = '';
  scrollTo(0, 0);
  const play = await game.start(ctx, option);
  if (my !== token) return;
  current.play = play;
}

/** Ce qu'un jeu peut faire. Tout s'arrête de soi-même quand on quitte l'écran. */
function createContext(game, saved, my) {
  const isAlive = () => my === token && state.view === 'arcade';
  let end = 0;
  let timer = 0;
  let score = 0;
  let shown = null;
  const ctx = {
    saved,
    ticking: 0,

    /** Options de drawBoard, et : marked (cases surlignées), dots, stars, isBlind (sans repères). */
    draw({ marked = [], dots = [], stars: starred = [], isBlind = false, ...options }) {
      if (!isAlive()) return;
      shown = options;
      const board = $('aBoard');
      drawBoard({ element: board, isQuick: true, ...options });
      const square = (name) => board.querySelector(`[data-s="${name}"]`);
      for (const name of marked) square(name).classList.add('hl');
      for (const name of dots) square(name).classList.add('dot');
      for (const name of starred)
        square(name).insertAdjacentHTML('beforeend', '<i class="prize" aria-hidden="true">★</i>');
      board.classList.toggle('blind', isBlind);
      if (current?.play?.move) input.decorate();
    },
    redraw: () => shown && ctx.draw(shown),
    /** @param {string} title texte ou HTML écrit par le jeu, jamais un texte venu de l'extérieur */
    say(title, text = '', color = '') {
      if (isAlive()) $('aPanel').innerHTML = `<h2 class="${color}">${title}</h2><p>${text}</p>`;
    },
    bar(html) {
      if (isAlive()) $('aBar').innerHTML = html;
    },
    /** @param {[string, string, string?][]} list action, texte, « main » pour le bouton vert */
    buttons(list) {
      if (isAlive()) $('aButtons').innerHTML = list.map((item) => dockButton(...item)).join('');
    },
    later(action, delay) {
      clearTimeout(timer);
      timer = setTimeout(() => isAlive() && action(), delay);
    },
    stopLater: () => clearTimeout(timer),
    /** Compte à rebours dans la barre du haut, à côté du score. */
    clock(seconds, onEnd) {
      end = Date.now() + seconds * 1000;
      ctx.ticking = setInterval(() => {
        if (!isAlive()) return clearInterval(ctx.ticking);
        if (Date.now() < end) return drawClock();
        clearInterval(ctx.ticking);
        return onEnd();
      }, 200);
    },
    addTime(seconds) {
      end += seconds * 1000;
      drawClock();
    },
    score(value) {
      score = value;
      drawClock();
    },
    hit: () => react('tick'),
    miss: () => react('mistake'),
    shake(name) {
      const square = $('aBoard').querySelector(`[data-s="${name}"]`);
      square?.classList.add('no');
      setTimeout(() => square?.classList.remove('no'), 400);
    },
    /** Compte une manche gagnée, pour les jeux sans fin. */
    win: (bonus = 0) => recordActivity('jeu', bonus),
    save(change) {
      Object.assign(saved, change);
      return recordsOf().then((all) => storage.set('jeux', { ...all, [game.id]: { ...saved } }));
    },
    /** @param {number|null} result score à comparer au record, ou null s'il n'y en a pas */
    async finish(result, title = '', html = '', actions = null) {
      if (!isAlive()) return;
      clearInterval(ctx.ticking);
      clearTimeout(timer);
      current.play = { act: current.play?.act };
      const best = saved.best || 0;
      const isRecord = result != null && result > best;
      if (result != null) {
        await ctx.save({ best: Math.max(best, result), count: (saved.count || 0) + 1 });
        recordActivity('jeu', Math.min(30, result));
        if (!isAlive()) return;
      }
      hideBoard();
      if (result !== 0) react(isRecord ? 'record' : 'good');
      $('aPanel').innerHTML = `
        <div class="hero plain">
          <span class="badge big">${icon(isRecord ? 'trophy' : game.icon)}</span>
          ${result == null || !(result || best) ? '' : `<span class="tag">${isRecord ? t`Nouveau record !` : t`Record : ${best}`}</span>`}
          <h2${title ? '' : ' class="score"'}>${title || result}</h2>
          ${html}
        </div>`;
      ctx.buttons(
        actions || [
          ['menu', t`Autres jeux`],
          ['again', t`Recommencer`, 'main'],
        ],
      );
    },
    /** Positions de vraies parties, pour qui n'a pas encore les siennes. */
    somePositions: () => samplePositions(SAMPLE).catch(() => [START_FEN]),
  };
  function drawClock() {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    ctx.bar(
      `<strong>${score}</strong><time class="${left <= 10 ? 'bad' : ''}">${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</time><span></span>`,
    );
  }
  return ctx;
}

/** Pour les jeux où l'on joue un coup ; les autres reçoivent la case touchée. */
const nothing = new Chess();
nothing.clear();
const input = createMoveInput($('aBoard'), {
  position: () => current?.play?.position?.() ?? nothing,
  side: () => current?.play?.side?.() ?? null,
  onMove: (move) => current.play.move(move),
  redraw: () => current?.ctx.redraw(),
});

export function initArcade() {
  $('aBoard').addEventListener('click', ({ target }) => {
    const square = target.closest('[data-s]')?.dataset.s;
    if (square) current?.play?.tap?.(square);
  });
  $('aButtons').onclick = (event) => {
    const act = event.target.closest('button')?.dataset.act;
    if (!act || !current) return;
    if (act === 'begin' || act === 'again') begin(current.game, current.option);
    else if (act === 'menu') location.hash = current.game.menu ? `jeu-${current.game.id}` : 'jeux';
    else current.play?.act?.(act);
  };
}
