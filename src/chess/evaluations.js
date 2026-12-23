// Avis du moteur sur une position isolée, gardé en mémoire tant que l'appli est ouverte.
import { finalEvaluation } from './analysis.js';
import { evaluate } from './engine.js';

const evaluations = new Map();
const running = new Map(); // une position demandée deux fois n'est étudiée qu'une fois

export async function analysisOf(fen) {
  if (evaluations.has(fen)) return evaluations.get(fen);
  const known = finalEvaluation(fen);
  if (known) evaluations.set(fen, { ...known, over: true, best: '', pv: [] });
  else {
    if (!running.has(fen))
      running.set(
        fen,
        evaluate(fen).finally(() => running.delete(fen)),
      );
    evaluations.set(fen, await running.get(fen));
  }
  return evaluations.get(fen);
}

/** Avis déjà calculé, ou undefined. */
export const knownAnalysis = (fen) => evaluations.get(fen);
