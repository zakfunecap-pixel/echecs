// Analyse en arrière-plan : dernières parties, bilan des erreurs, puis adversaires suivis.
// Elle s'interrompt dès que le moteur est utile ailleurs ou que l'appli passe en arrière-plan.
import { analyse } from './chess/engine.js';
import { plies, positionsOf } from './chess/analysis.js';
import { AHEAD, RIVALS } from './config.js';
import { saveAnalysis } from './data/collection.js';
import { followedRivals } from './data/history.js';
import { insights } from './insights.js';
import { analyses, byDate, emit, games, newestGame, rivalGames, state, trainingGames } from './state.js';

const RECENT = 48 * 3600_000; // au-delà, la dernière partie attend qu'on la touche

const BUSY_VIEWS = ['game', 'play', 'practice', 'rush', 'problems']; // le moteur y sert à autre chose

let current = { stopped: true };

export function stopBackground() {
  current.stopped = true;
}

const allowed = () => !document.hidden && !BUSY_VIEWS.includes(state.view);

const lastOf = (list, count) => [...list].sort(byDate).slice(0, count);

/** Parties utiles à la fiche d'un adversaire et pas encore analysées. */
export function pendingFor(name) {
  const duels = [...games.values()].filter((game) => game.opp === name);
  return [
    ...lastOf(duels, RIVALS.analysedDuels),
    ...lastOf(rivalGames.get(name) || [], RIVALS.analysedOthers),
  ].filter((game) => !analyses.has(game.id));
}

/**
 * Ordre : dernière partie, fiche ouverte, autres parties récentes, dernières parties contre l'ordinateur,
 * bilan des erreurs, puis adversaires suivis.
 */
async function nextGame() {
  const newest = newestGame();
  if (newest && !analyses.has(newest.id) && Date.now() - newest.end < RECENT) return newest;
  if (state.rival) {
    const [game] = pendingFor(state.rival);
    if (game) return game;
  }
  const recent = [...lastOf(games.values(), AHEAD), ...lastOf(trainingGames.values(), AHEAD)].find(
    (game) => !analyses.has(game.id),
  );
  if (recent) return recent;
  const { pending } = await insights();
  return pending[0] || followedRivals().flatMap(pendingFor)[0];
}

export async function runBackground() {
  if (!current.stopped || !(games.size || trainingGames.size) || !allowed()) return;
  const run = (current = { stopped: false });
  const stopped = () => run.stopped || !allowed();
  try {
    for (;;) {
      const game = await nextGame();
      if (!game || stopped()) break;
      const { fens, end } = positionsOf(plies(game));
      const onStep = (done, total) => {
        state.progress = { id: game.id, done, total };
        emit('progress');
      };
      const evs = await analyse(fens, end, onStep, stopped);
      if (!evs) break;
      saveAnalysis(game.id, { evs });
    }
  } catch {
    // Le moteur n'a pas démarré : nouvel essai au prochain passage.
  }
  run.stopped = true;
}

/** À appeler quand de nouvelles parties arrivent : la plus récente passe devant. */
export function restartBackground() {
  stopBackground();
  runBackground();
}
