// Point d'entrée : prépare les écrans, puis affiche celui que désigne l'adresse.
//
//   #                        accueil
//   #parties                 liste des parties
//   #g-<partie>              analyse d'une partie
//   #adversaires             liste des adversaires, puis #adversaire-<pseudo>
//   #erreurs                 bilan des erreurs, puis #erreurs-<type>
//   #apprendre               séance du jour et menu, puis #apprendre-<rubrique>
//   #ouvertures              tout le répertoire, puis #ouverture-<ouverture>
//   #variante-<variante>     une variante coup par coup, et sa suite
//   #defense                 ce que jouent les adversaires, et comment répondre
//   #lecon-<leçon>           leçon de tactique ou de stratégie
//   #gagner                  parties gagnantes à rejouer
//   #problemes               menu des problèmes, puis #problemes-suite, -jour, -rates, -parcours ou -<thème>
//   #eclair                  série de tactiques en temps limité
//   #profil                  fautes qui se répètent, et quand l'utilisateur joue moins bien
//   #progres                 évolution, puis #temps (gestion de la pendule)
//   #seance-<source>         entraînement, voir chess/session.js
//   #jeux                    mini-jeux, puis #jeu-<jeu>
//   #legende-<partie>        partie célèbre coup par coup
//   #trophees                récompenses
//   #reglages                joueur, langue, apparence, ambiance, hors ligne
//   #jouer                   partie contre l'ordinateur
//   #libre                   échiquier libre, puis #libre-<position>
import { restartBackground, runBackground, stopBackground } from './background.js';
import { OWNER } from './config.js';
import { loadPieces } from './board.js';
import { warmUp } from './chess/engine.js';
import { initCharts } from './chart.js';
import { GROUP_NAME } from './chess/mistakes.js';
import { OPENINGS } from './chess/openings.js';
import { LESSONS } from './chess/themes.js';
import { loadActivity } from './data/activity.js';
import { loadStored } from './data/collection.js';
import { forgetOldRivals, loadRivals } from './data/history.js';
import { loadProgress } from './data/progress.js';
import { loadSkills } from './data/skills.js';
import { choosePlayer, player } from './data/player.js';
import { forgetOldSessions } from './data/savedSession.js';
import { hasOwnerData } from './data/storage.js';
import { startOffline } from './data/offline.js';
import { startSync } from './data/sync.js';
import { initSkin } from './skin.js';
import { $, openRow, OUTCOME } from './dom.js';
import { hush, initFun } from './fun.js';
import { initRadar } from './radar.js';
import { translatePage } from './staticText.js';
import { initStepGestures } from './steps.js';
import { findGame, games, newestGame, on, state } from './state.js';
import { drawDefence } from './views/defence.js';
import { drawErrorGroup, drawErrors } from './views/errors.js';
import { leaveTrial } from './views/explorer.js';
import { closeGame, gameTitle, initGameView, openGame } from './views/game.js';
import { drawHome } from './views/home.js';
import { initImportDialog } from './views/importDialog.js';
import { drawLearn, drawLesson, drawOpening, drawOpenings, drawVariation } from './views/learn.js';
import { initLanguage } from './views/language.js';
import { drawList, initListView } from './views/list.js';
import { drawOpponent, drawOpponents } from './views/opponents.js';
import { drawFree } from './views/free.js';
import { initPlayView, openPlay } from './views/play.js';
import { drawClock, drawProgress } from './views/progress.js';
import { askPlayer, initPlayerDialog } from './views/player.js';
import { drawProfile } from './views/profile.js';
import { closeProblems, initProblemsView, openProblems } from './views/problems.js';
import { closeRush, initRushView, openRush } from './views/rush.js';
import { closeArcade, drawGames, drawLegend, initArcade, openArcade } from './views/arcade.js';
import { drawSettings } from './views/settings.js';
import { drawTrophies } from './views/trophies.js';
import { drawWinning } from './views/winning.js';
import { closePractice, initPracticeView, openPractice } from './views/practice.js';
import { t } from './i18n.js';

/**
 * Écrans de lecture, affichés dans #page. Chaque fonction rend du HTML, ou :
 *   { html, title, draw (après affichage), actions (boutons data-act), more, filter,
 *     isWaiting (écran vide, à redessiner dès que des parties arrivent) }
 * ou null si l'élément demandé n'existe pas.
 */
const PAGES = {
  accueil: drawHome,
  progres: drawProgress,
  profil: drawProfile,
  temps: drawClock,
  gagner: drawWinning,
  erreurs: (group) => (group ? GROUP_NAME[group] && drawErrorGroup(group) : drawErrors()),
  apprendre: drawLearn,
  ouvertures: drawOpenings,
  ouverture: (id) => OPENINGS[id] && drawOpening(id),
  variante: drawVariation,
  defense: drawDefence,
  lecon: (id) => LESSONS[id] && drawLesson(id),
  libre: drawFree,
  adversaires: drawOpponents,
  jeux: drawGames,
  legende: drawLegend,
  trophees: drawTrophies,
  reglages: drawSettings,
  adversaire: (name) => drawOpponent(decodeURIComponent(name)),
};
const TITLES = {
  progres: t`Mes progrès`,
  profil: t`Mon profil`,
  temps: t`Mon temps`,
  erreurs: t`Mes erreurs`,
  apprendre: t`Apprendre`,
  ouvertures: t`Mes ouvertures`,
  defense: t`Me défendre`,
  libre: t`Échiquier libre`,
  jeux: t`Mini-jeux`,
  trophees: t`Mes trophées`,
  reglages: t`Réglages`,
};
const TABS = ['', 'jouer', 'problemes', 'apprendre', 'parties'];
/** Écrans rangés sous un onglet, à côté de son premier écran : voir views/subnav.js. */
const UNDER = { jeux: 'problemes', progres: 'parties', adversaires: 'parties' };
const isTop = (hash) => TABS.includes(hash) || Boolean(UNDER[hash]);
const SECTIONS = ['list', 'page', 'practice', 'rush', 'problems', 'arcade', 'play', 'game'];

let trail = ['']; // écrans traversés depuis l'onglet, pour le bouton retour
const scrolls = new Map(); // position de défilement par écran
let page = null; // écran de lecture affiché : { hash, … }
let drawing = 0;
let wantedPly = null; // demi-coup à montrer dans la prochaine partie ouverte

const ENGINE_DELAY = 1500; // ms : l'écran d'abord, le moteur ensuite

const go = (hash) => (location.hash = hash);

function openAt(gameId, ply) {
  wantedPly = ply;
  go(`g-${gameId}`);
}

const isLearning = (hash) => hash.startsWith('apprendre-');

/** Tient à jour le chemin de retour. @returns {boolean} true si on revient en arrière */
function updateTrail(hash) {
  if (isTop(hash)) {
    const isBack = trail.at(-2) === hash;
    trail = [hash];
    return isBack;
  }
  if (trail.at(-2) === hash) {
    trail.pop();
    return true;
  }
  // D'une rubrique d'« Apprendre » à l'autre, le retour mène toujours au menu.
  if (isLearning(trail.at(-1)) && isLearning(hash)) trail.pop();
  if (trail.at(-1) !== hash) trail.push(hash);
  return false;
}

function showSection(view, { title, tab = null }) {
  state.view = view;
  for (const id of SECTIONS) $(id).hidden = id !== view;
  $('title').textContent = title;
  $('tabs').hidden = tab === null;
  for (const button of $('tabs').children) {
    if (button.dataset.go === tab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  $('back').hidden = tab !== null;
  $('check').hidden = $('sync').hidden = tab !== '' && view !== 'list';
  $('add').hidden = view !== 'list';
  $('settings').hidden = tab === null || view === 'list';
  $('toast').hidden = true;
}

let currentHash = null;

function route() {
  const hash = location.hash.slice(1);
  if (currentHash !== null) scrolls.set(currentHash, scrollY);
  currentHash = hash;
  const isBack = updateTrail(hash);
  const [, name, key] = hash.match(/^([a-z]*)-?(.*)$/);
  const scroll = isBack || hash === '' || isLearning(hash) ? scrolls.get(hash) || 0 : 0;

  page = null;
  hush(); // la pique visait l'écran d'avant
  $('dlg').hidden = true;
  if (name !== 'g') closeGame();
  if (name !== 'seance' && name !== 'g') closePractice();
  if (name !== 'eclair') closeRush();
  if (name !== 'problemes') closeProblems();
  if (name !== 'jeu') closeArcade();
  if (name !== 'adversaire') state.rival = '';

  const game = name === 'g' && findGame(key);
  if (game) {
    showSection('game', { title: gameTitle(game) });
    openGame(game, wantedPly);
    wantedPly = null;
    return;
  }
  if (name === 'seance') {
    showSection('practice', { title: t`Entraînement` });
    scrollTo(0, 0);
    openPractice(key).then((title) => title && currentHash === hash && ($('title').textContent = title));
    return;
  }
  if (name === 'eclair') {
    showSection('rush', { title: key === 'survie' ? t`Survie` : t`Série éclair` });
    scrollTo(0, 0);
    openRush(key);
    return;
  }
  if (name === 'problemes') {
    showSection('problems', { title: t`Problèmes`, tab: key ? null : 'problemes' });
    scrollTo(0, scroll);
    openProblems(key).then((title) => title && currentHash === hash && ($('title').textContent = title));
    return;
  }
  if (name === 'jeu') {
    showSection('arcade', { title: t`Mini-jeux` });
    scrollTo(0, 0);
    openArcade(key).then((title) => {
      if (currentHash !== hash) return;
      if (title) $('title').textContent = title;
      else go('jeux');
    });
    return;
  }
  if (name === 'jouer') {
    showSection('play', { title: key ? t`Exercice` : t`Jouer`, tab: key ? null : 'jouer' });
    scrollTo(0, 0);
    stopBackground();
    openPlay();
    return;
  }
  if (name !== 'parties') {
    // Une adresse vide ou inconnue mène à l'accueil.
    const isHome = !PAGES[name] || name === 'accueil';
    const tab = isHome ? '' : TABS.includes(hash) ? hash : (UNDER[hash] ?? null);
    showSection('page', { title: TITLES[name] || '', tab });
    $('page').innerHTML = `<p class="empty">${t`Un instant…`}</p>`;
    page = { hash, name: isHome ? 'accueil' : name, key };
    drawPage(scroll);
  } else {
    showSection('list', { title: t`Mes parties`, tab: 'parties' });
    drawList();
    scrollTo(0, scroll);
  }
  runBackground();
}

/** @param {number} [scroll] position à rétablir ; sans elle, l'écran est redessiné sur place */
async function drawPage(scroll) {
  const target = page;
  const my = ++drawing;
  const result = await PAGES[target.name](target.key);
  if (my !== drawing || page !== target) return;
  if (!result) {
    go('');
    return;
  }
  const content = typeof result === 'string' ? { html: result } : result;
  Object.assign(target, { draw: null, actions: {}, more: null, filter: null, isWaiting: false }, content);
  const position = scroll ?? scrollY;
  $('page').innerHTML = content.html;
  content.draw?.();
  if (content.title) $('title').textContent = content.title;
  scrollTo(0, position);
}

/** Redessine l'écran de lecture quand ses données changent, sans gêner une saisie en cours. */
let refreshTimer = 0;
function refreshPage() {
  // Une leçon ou une ouverture garde sa place dans l'exemple : rien n'y change en direct.
  const isFixed = ['lecon', 'ouverture', 'variante', 'gagner', 'libre', 'legende'].includes(page?.name);
  if (!page || (isFixed && !page.isWaiting)) return;
  const target = page;
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    // L'écran a pu changer entre-temps.
    if (page === target && !$('page').contains(document.activeElement?.closest('select,input'))) drawPage();
  }, 400);
}

function initPage() {
  // Tout élément portant data-go mène à un écran.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-go]');
    if (link) go(link.dataset.go);
  });
  $('page').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || !page) return;
    const { act, game, ply, id } = button.dataset;
    if (act) page.actions[act]?.();
    else if (game) openAt(game, ply ? +ply : null);
    else if (id) openRow(event);
    else if ('more' in button.dataset) {
      page.more();
      drawPage();
    }
  });
  $('page').addEventListener('change', (event) => {
    if (event.target.dataset.filter !== 'period') return;
    page.filter({ period: event.target.value });
    event.target.blur();
    drawPage();
  });
  $('page').addEventListener('input', async (event) => {
    if (event.target.id !== 'search') return;
    page.filter({ name: event.target.value });
    await drawPage();
    const search = $('search');
    search?.focus();
    search?.setSelectionRange(search.value.length, search.value.length);
  });
}

/** Prévient qu'une partie est arrivée pendant qu'on regarde autre chose. */
function announce(game) {
  if (state.view === 'list' || page?.name === 'accueil') return;
  showToast(
    t`Nouvelle partie : ${OUTCOME[game.outcome].toLowerCase()} contre ${game.opp}. Voir l'analyse`,
    `g-${game.id}`,
  );
}

/** Bandeau en haut de l'écran : un appui mène à `hash`. */
function showToast(text, hash) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  $('toast').onclick = () => go(hash);
}

async function start() {
  translatePage();
  initSkin();
  initLanguage();
  initPlayerDialog();
  // Avant le choix du pseudo, l'appli ne servait qu'à son propriétaire : on garde ses données.
  if (!player() && (await hasOwnerData())) choosePlayer({ name: OWNER });
  initFun();
  initRadar();
  if (!player()) {
    askPlayer();
    return;
  }
  loadPieces();
  initPage();
  initListView();
  initImportDialog();
  initStepGestures();
  initGameView();
  initPlayView();
  initPracticeView(openAt);
  initRushView();
  initProblemsView();
  initArcade();
  initCharts($('page'));
  initCharts($('qPanel'));
  $('back').onclick = () => leaveTrial() || go(trail.at(-2) ?? '');

  await Promise.all([loadStored(), loadProgress(), loadActivity(), loadSkills()]);
  await loadRivals();
  addEventListener('hashchange', route);
  on('games', restartBackground);
  on('rivals', restartBackground);
  // Première fois : sans partie, l'accueil dit où en est la recherche.
  on('sync', () => !games.size && page?.name === 'accueil' && refreshPage());
  for (const event of ['games', 'analysis', 'rivals', 'insights', 'conversion']) on(event, refreshPage);
  on('progress', () => {
    const { id, done } = state.progress;
    if (page?.name === 'accueil' && id === newestGame()?.id && done % 8 === 0) refreshPage();
  });
  on('newGame', announce);
  on('levelUp', ({ level }) => showToast(t`Niveau ${level} ! Continue comme ça.`, 'trophees'));
  document.addEventListener('visibilitychange', () => !document.hidden && runBackground());
  on('offline', () => /accueil|reglages/.test(page?.name) && refreshPage());
  route();
  startSync();
  startOffline().catch(() => {});
  setTimeout(() => {
    warmUp();
    forgetOldRivals();
    forgetOldSessions();
  }, ENGINE_DELAY);
}

start();
