// Point d'entrée : prépare les écrans, puis affiche celui que désigne l'adresse.
//
//   #            liste des parties
//   #erreurs     bilan des erreurs
//   #jouer       partie contre l'ordinateur
//   #g-<partie>  analyse d'une partie
import { restartBackground, runBackground, stopBackground } from './background.js';
import { loadPieces } from './board.js';
import { loadStored } from './data/collection.js';
import { startSync } from './data/sync.js';
import { $, OUTCOME } from './dom.js';
import { findGame, on, state, trainingGames } from './state.js';
import { drawErrors, initErrorsView } from './views/errors.js';
import { closeGame, gameTitle, initGameView, openGame } from './views/game.js';
import { initImportDialog } from './views/importDialog.js';
import { drawList, initListView } from './views/list.js';
import { initPlayView, openPlay } from './views/play.js';

const TITLES = { list: 'Mes parties', errors: 'Mes erreurs', play: 'Jouer' };
const HASH_OF = { list: '', errors: 'erreurs', play: 'jouer' };

let listScroll = 0;
let backTo = 'list'; // écran où ramène « retour » depuis une partie
let wantedPly = null; // demi-coup à montrer dans la prochaine partie ouverte

function route() {
  const hash = location.hash.slice(1);
  const game = hash.startsWith('g-') && findGame(hash.slice(2));
  const next = game ? 'game' : hash === 'erreurs' ? 'errors' : hash === 'jouer' ? 'play' : 'list';
  const previous = state.view;
  if (previous === 'list' && next !== 'list') listScroll = scrollY;
  if (game && previous !== 'game') {
    backTo = trainingGames.has(game.id) ? 'play' : previous;
  }
  state.view = next;

  for (const view of ['list', 'errors', 'play', 'game']) $(view).hidden = view !== next;
  $('nav').hidden = next !== 'game';
  $('back').hidden = next === 'list';
  $('add').hidden = $('goPlay').hidden = next !== 'list';
  $('toast').hidden = true;
  $('title').textContent = game ? gameTitle(game) : TITLES[next];

  if (game) {
    openGame(game, wantedPly);
    wantedPly = null;
    return;
  }
  closeGame();
  if (next === 'play') {
    scrollTo(0, 0);
    stopBackground();
    openPlay();
    return;
  }
  if (next === 'list') drawList();
  scrollTo(0, next === 'list' ? listScroll : 0);
  drawErrors();
  runBackground();
}

/** Prévient qu'une partie est arrivée pendant qu'on regarde autre chose. */
function announce(game) {
  if (state.view === 'list') return;
  $('toast').textContent =
    `Nouvelle partie : ${OUTCOME[game.outcome].toLowerCase()} contre ${game.opp}. Voir l'analyse`;
  $('toast').hidden = false;
  $('toast').onclick = () => (location.hash = `g-${game.id}`);
}

async function start() {
  loadPieces();
  initListView();
  initImportDialog();
  initGameView();
  initPlayView();
  initErrorsView((id, ply) => {
    wantedPly = ply;
    location.hash = `g-${id}`;
  });
  $('back').onclick = () => (location.hash = state.view === 'game' ? HASH_OF[backTo] : '');

  await loadStored();
  addEventListener('hashchange', route);
  on('games', restartBackground);
  on('newGame', announce);
  document.addEventListener('visibilitychange', () => !document.hidden && runBackground());
  route();
  startSync();
}

start();
