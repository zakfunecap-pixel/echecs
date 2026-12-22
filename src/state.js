// État partagé par les écrans, et petit système d'événements pour les tenir à jour.
//
// Événements : 'games' (liste modifiée), 'analysis' (analyse enregistrée), 'sync' (message de
// synchronisation), 'progress' (avancement de l'analyse en arrière-plan), 'newGame' (partie arrivée),
// 'rivals' (parties d'un adversaire lues), 'progressMade' (exercice ou variante travaillé).

/** @type {Map<string, import('./chess/analysis.js').Game>} Parties chess.com, par identifiant. */
export const games = new Map();

/** @type {Map<string, import('./chess/analysis.js').Game>} Parties jouées contre l'ordinateur. */
export const trainingGames = new Map();

/** @type {Map<string, {evs: import('./chess/analysis.js').Evaluation[]}>} Analyses, par partie. */
export const analyses = new Map();

/** @type {Map<string, object[]>} Parties des adversaires suivis contre d'autres joueurs, par pseudo. */
export const rivalGames = new Map();

export const state = {
  view: 'list', // écran affiché, voir app.js
  syncMessage: '',
  rival: '', // adversaire dont la fiche est ouverte : ses parties passent devant à l'analyse
  progress: null, // { id, done, total }
};

const listeners = {};

export function on(event, listener) {
  (listeners[event] ||= []).push(listener);
}

export function emit(event, detail) {
  for (const listener of listeners[event] || []) listener(detail);
}

export const byDate = (a, b) => b.end - a.end;

/** Partie chess.com la plus récente, ou null. */
export function newestGame() {
  return [...games.values()].reduce((last, game) => (!last || game.end > last.end ? game : last), null);
}

export const findGame = (id) => games.get(id) || trainingGames.get(id);
