// Choix du coup de l'ordinateur selon le niveau.
import { search } from './engine.js';

/**
 * depth : profondeur de recherche.
 * tolerance : plus elle est grande, plus l'ordinateur accepte des coups moins bons (centièmes de pion).
 * Aucun Elo n'est annoncé : il n'a pas été mesuré.
 */
export const LEVELS = [
  { name: 'Débutant', depth: 3, tolerance: 220 },
  { name: 'Facile', depth: 5, tolerance: 110 },
  { name: 'Moyen', depth: 7, tolerance: 45 },
  { name: 'Fort', depth: 10, tolerance: 12 },
  { name: 'Maximum', depth: 16, tolerance: 0 },
];

const MATE_VALUE = 5000;
const valueOf = (move) => (move.mate == null ? move.cp : move.mate > 0 ? MATE_VALUE : -MATE_VALUE);

/**
 * Tire un coup au sort : plus il est mauvais, moins il a de chances d'être joué.
 * @param {{move: string, cp?: number, mate?: number}[]} moves du meilleur au moins bon
 */
export function pickMove(moves, tolerance, random = Math.random()) {
  if (!tolerance) return moves[0].move;
  const best = valueOf(moves[0]);
  const weights = moves.map((move) => Math.exp((valueOf(move) - best) / tolerance));
  let left = random * weights.reduce((sum, weight) => sum + weight, 0);
  for (const [i, weight] of weights.entries()) {
    left -= weight;
    if (left <= 0) return moves[i].move;
  }
  return moves[0].move;
}

export async function opponentMove(fen, { depth, tolerance }) {
  return pickMove(await search(fen, { depth, movetime: 1200, lines: tolerance ? 12 : 1 }), tolerance);
}

export const hintMove = async (fen) => (await search(fen, { depth: 14, movetime: 900, lines: 1 }))[0].move;
