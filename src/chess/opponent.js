// Choix du coup de l'ordinateur selon le niveau.
//
// But : des fautes crédibles, pas des coups parfaits mêlés à des gaffes absurdes. Deux mécanismes :
//   - à certains coups, l'ordinateur « regarde court » : il choisit le coup qui paraît bon tout de suite,
//     sans voir la réponse. C'est l'erreur typique d'un joueur amateur ;
//   - sinon, il hésite entre plusieurs coups presque aussi bons, d'autant plus que le niveau est bas.
// Les réglages ont été mesurés avec tools/measure-levels.mjs.
import { Chess } from '../../vendor/chess.js';
import { whiteChances } from './analysis.js';
import { search as engineSearch } from './engine.js';

export const MAX_LEVEL = 20;

/** Finales et avantages à concrétiser : l'adversaire se défend bien, sinon l'exercice n'apprend rien. */
export const EXERCISE_LEVEL = 18;

const clamp = (level) => Math.min(MAX_LEVEL, Math.max(1, level));

// Mesuré : au niveau 11, l'ordinateur se trompe autant que des joueurs de blitz classés autour de 850.
const REFERENCE = { level: 11, rating: 850, step: 100 };

/** Niveau qui joue à peu près comme un joueur de ce classement en blitz. */
export const levelFor = (rating) =>
  clamp(Math.round(REFERENCE.level + (rating - REFERENCE.rating) / REFERENCE.step));

/**
 * Ajuste le niveau après une partie : un cran de plus après une victoire, un de moins après deux
 * défaites de suite. L'utilisateur perd donc un peu plus souvent qu'il ne gagne.
 * @param {{level: number, auto: boolean, losses: number}} strength
 * @param {boolean} isHelped indice demandé ou coup annulé : une victoire aidée ne fait pas monter
 */
export function adjust(strength, outcome, isHelped) {
  const { level, auto, losses } = strength;
  if (!auto) return strength;
  if (outcome === 'win') return { ...strength, level: isHelped ? level : clamp(level + 1), losses: 0 };
  if (outcome === 'draw') return { ...strength, losses: 0 };
  return losses ? { ...strength, level: clamp(level - 1), losses: 0 } : { ...strength, losses: 1 };
}

const FINE = 15; // jusqu'ici, de petits écarts : c'est là que joue l'utilisateur

/** Profondeur, part des coups regardés court, et hésitation (en points de chances) dans chaque cas. */
export function settingsOf(level) {
  const t = level <= FINE ? (level - 1) / 22 : 1 - (4 / 11) * ((MAX_LEVEL - level) / (MAX_LEVEL - FINE));
  return {
    depth: Math.round(5 + 9 * t),
    blind: 0.9 * (1 - t) ** 1.2,
    hesitation: 0.25 + 8 * (1 - t) ** 1.5,
    haste: 0.5 + 18 * (1 - t) ** 1.5,
  };
}

const LINES = 14;
const GLANCE = { depth: 1, movetime: 200, lines: 40 }; // presque tous les coups possibles
const MATE_VALUE = 3000;
const valueOf = ({ mate, cp }) => (mate == null ? cp : Math.sign(mate) * (MATE_VALUE - Math.abs(mate)));

/** Ce qu'un coup coûte par rapport au meilleur : chances perdues, plus un peu de matériel. */
function costOf(move, best) {
  const chances = whiteChances({ cp: valueOf(best) }) - whiteChances({ cp: valueOf(move) });
  // Quand la partie est déjà gagnée, les chances ne bougent plus : le matériel évite de tourner en rond.
  return chances + Math.min(600, valueOf(best) - valueOf(move)) / 60;
}

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const distance = (a, b) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(a[1] - b[1]));

/**
 * Goût d'un personnage : points de chances qu'il est prêt à perdre pour jouer le coup qui lui ressemble.
 * @param {'greedy'|'attack'|'cautious'|'tricky'|''} style
 * @returns {(uci: string) => number}
 */
export function tasteOf(style, fen) {
  if (!style) return () => 0;
  const chess = new Chess(fen);
  const me = chess.turn();
  const rival = me === 'w' ? 'b' : 'w';
  const [king] = chess.findPiece({ type: 'k', color: rival });
  const moves = new Map(chess.moves({ verbose: true }).map((move) => [move.lan, move]));
  return (uci) => {
    const move = moves.get(uci);
    if (!move) return 0;
    const isCheck = /[+#]/.test(move.san);
    const closer = distance(move.from, king) - distance(move.to, king);
    if (style === 'greedy') return move.captured ? 2 + VALUE[move.captured] : 0;
    if (style === 'attack') return (isCheck ? 5 : 0) + (move.piece === 'k' ? 0 : Math.max(0, closer));
    if (style === 'cautious') {
      const isTrade = move.captured && VALUE[move.captured] >= VALUE[move.piece];
      return (
        (move.san.startsWith('O-O') ? 6 : 0) +
        (isTrade ? 3 : 0) +
        (isCheck ? -1 : 0) -
        Math.max(0, closer - 1)
      );
    }
    // Piégeur : il laisse une pièce attaquer quelque chose plutôt que de prendre tout de suite.
    const after = new Chess(move.after.replace(` ${rival} `, ` ${me} `).replace(/ [a-h][36] /, ' - '));
    const threats = after
      .moves({ verbose: true })
      .filter(({ from, captured }) => from === move.to && VALUE[captured] > 1);
    return Math.min(6, 3 * threats.length) + (move.captured ? -1 : 0);
  };
}

/**
 * Tire un coup au sort : plus il est mauvais, moins il a de chances d'être joué.
 * @param {{move: string, cp?: number, mate?: number}[]} moves du meilleur au moins bon
 */
export function pickMove(moves, hesitation, random = Math.random(), taste = () => 0) {
  const costs = moves.map((move) => costOf(move, moves[0]) - taste(move.move));
  const lowest = Math.min(...costs);
  const weights = costs.map((cost) => Math.exp(-(cost - lowest) / hesitation));
  let left = random * weights.reduce((sum, weight) => sum + weight, 0);
  for (const [i, weight] of weights.entries()) {
    left -= weight;
    if (left <= 0) return moves[i].move;
  }
  return moves[0].move;
}

const freshSearch = (fen, options) => engineSearch(fen, { ...options, isFresh: true });

/** @returns {Promise<string>} coup choisi, comme « e2e4 » */
export async function opponentMove(
  fen,
  level,
  { search = freshSearch, random = Math.random, style = '' } = {},
) {
  const { depth, blind, hesitation, haste } = settingsOf(level);
  let taste;
  try {
    taste = tasteOf(style, fen);
  } catch {
    taste = undefined; // position que l'autre camp ne peut pas regarder (roi en échec) : pas de goût cette fois
  }
  const like = (uci) => {
    try {
      return taste ? taste(uci) : 0;
    } catch {
      return 0;
    }
  };
  if (random() < blind) return pickMove(await search(fen, GLANCE), haste, random(), like);
  return pickMove(await search(fen, { depth, movetime: 1200, lines: LINES }), hesitation, random(), like);
}

export const hintMove = async (fen) =>
  (await engineSearch(fen, { depth: 14, movetime: 900, lines: 1 }))[0].move;
