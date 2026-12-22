// Avis du moteur sur une position isolée, gardé en mémoire tant que l'appli est ouverte.
import { finalEvaluation } from './analysis.js';
import { evaluate } from './engine.js';

const evaluations = new Map();

export async function analysisOf(fen) {
  if (!evaluations.has(fen)) {
    const known = finalEvaluation(fen);
    evaluations.set(fen, known ? { ...known, over: true, best: '', pv: [] } : await evaluate(fen));
  }
  return evaluations.get(fen);
}

/** Avis déjà calculé, ou undefined. */
export const knownAnalysis = (fen) => evaluations.get(fen);
