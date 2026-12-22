// Analyse en arrière-plan : la dernière partie d'abord, puis les parties de blitz du bilan.
// Elle s'interrompt dès que le moteur est utile ailleurs ou que l'appli passe en arrière-plan.
import { analyse } from './chess/engine.js';
import { plies, positionsOf } from './chess/analysis.js';
import { computeStats } from './chess/stats.js';
import { saveAnalysis } from './data/collection.js';
import { analyses, emit, games, newestGame, state } from './state.js';

const RECENT = 48 * 3600_000; // au-delà, la dernière partie attend qu'on la touche

let current = { stopped: true };

export function stopBackground() {
  current.stopped = true;
}

const allowed = () => !document.hidden && (state.view === 'list' || state.view === 'errors');

async function nextGame() {
  const newest = newestGame();
  if (newest && !analyses.has(newest.id) && Date.now() - newest.end < RECENT) return newest;
  return (await computeStats(games, analyses)).pending[0];
}

export async function runBackground() {
  if (!current.stopped || !games.size || !allowed()) return;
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
