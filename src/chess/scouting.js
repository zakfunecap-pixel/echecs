// Portrait d'un adversaire : ce qu'il joue, où il se trompe, et comment jouer contre lui.
//
// Deux sources : les parties contre l'utilisateur, et pour les adversaires les plus fréquents leurs
// parties récentes contre d'autres joueurs. Chaque conseil indique le nombre de parties sur lequel il
// s'appuie. Rien de tout cela ne quitte l'appareil.
import { isError, plies, review } from './analysis.js';
import { classify, GROUP_OF } from './mistakes.js';
import { firstMoves, openingOf } from './repertoire.js';
import { spoken } from './words.js';

const ENOUGH = 5; // parties d'une même situation avant d'en tirer un conseil
const PHASES = {
  ouverture: "dans l'ouverture",
  'milieu de jeu': 'au milieu de la partie',
  finale: 'en finale',
};

const share = (count, total) => (total ? count / total : 0);
const tally = (list, keyOf) => {
  const counts = new Map();
  for (const entry of list) {
    const key = keyOf(entry);
    if (key != null) counts.set(key, [...(counts.get(key) || []), entry]);
  }
  return [...counts.entries()].sort((a, b) => b[1].length - a[1].length);
};

/** Point de vue d'un joueur sur une partie : camp, résultat, façon de finir. */
function viewOf(game, name) {
  const isWhite = game.white.toLowerCase() === name.toLowerCase();
  const side = isWhite ? 'w' : 'b';
  const outcome =
    game.side === side ? game.outcome : { win: 'loss', loss: 'win', draw: 'draw' }[game.outcome];
  return { game, side, outcome, moves: firstMoves(game) };
}

/** Début choisi par un joueur : premier coup avec les blancs, réponse au premier coup avec les noirs. */
function systemOf({ side, moves }) {
  if (moves.length < 4) return null;
  const [first, second] = moves.map((move) => spoken(move.san));
  return side === 'w' ? first : `${second} contre ${first}`;
}

const scoreOf = (views) =>
  share(
    views.reduce((sum, { outcome }) => sum + { win: 1, draw: 0.5, loss: 0 }[outcome], 0),
    views.length,
  );

/** Grosses erreurs d'un joueur dans une partie analysée. */
function mistakesOf({ game, side }, evs) {
  return review(game, plies(game), evs)
    .moves.filter((move) => move.color === side && move.kind === 'blunder' && isError(move))
    .map((move) => ({
      game,
      move,
      ply: move.i + 1,
      group: GROUP_OF[classify(move, evs[move.i], evs[move.i + 1])],
    }));
}

/**
 * @param {string} name pseudo de l'adversaire
 * @param {object[]} duels parties contre l'utilisateur
 * @param {object[]} others parties de l'adversaire contre d'autres joueurs
 * @param {Map<string, {evs: object[]}>} analyses
 */
export function scout(name, duels, others, analyses) {
  const views = [...duels, ...others]
    .map((game) => viewOf(game, name))
    .filter(({ moves }) => moves.length > 3);
  const systems = (side) =>
    tally(
      views.filter((view) => view.side === side),
      systemOf,
    ).map(([system, list]) => ({ system, count: list.length, score: scoreOf(list) }));

  const analysed = views.filter(({ game }) => analyses.has(game.id));
  const mistakes = analysed.flatMap((view) => mistakesOf(view, analyses.get(view.game.id).evs));
  const mine = analysed
    .filter(({ game }) => duels.includes(game))
    .flatMap((view) => {
      const side = view.side === 'w' ? 'b' : 'w';
      return mistakesOf({ ...view, side }, analyses.get(view.game.id).evs);
    });
  const lost = views.filter(({ outcome }) => outcome === 'loss');

  return {
    games: views.length,
    analysed: analysed.length,
    asWhite: systems('w'),
    asBlack: systems('b'),
    mistakes,
    groups: tally(mistakes, (mistake) => mistake.group).map(([group, list]) => ({
      group,
      count: list.length,
      list,
    })),
    phases: Object.keys(PHASES).map((phase) => ({
      phase,
      count: mistakes.filter(({ move }) => move.phase === phase).length,
    })),
    myGroups: tally(mine, (mistake) => mistake.group).map(([group, list]) => ({ group, count: list.length })),
    lost: lost.length,
    lostOnTime: lost.filter(({ game }) => game.reason === 'temps').length,
    myOpenings: tally(duels, (game) => openingOf(game)).map(([id, list]) => ({
      id,
      count: list.length,
      score: share(
        list.reduce((sum, { outcome }) => sum + { win: 1, draw: 0.5, loss: 0 }[outcome], 0),
        list.length,
      ),
    })),
  };
}

const percent = (value) => `${Math.round(100 * value)} %`;

const ATTACK = {
  pieces:
    'laisse souvent des pièces en prise. Garde la tension, multiplie les petites menaces et regarde à chaque coup ce qui est sans défense.',
  tactique: 'tombe dans les combinaisons. Garde les pièces, ouvre le jeu et cherche les doubles attaques.',
  mat: 'défend mal son roi. Garde les dames et amène tes pièces près du roque.',
  occasion:
    'laisse passer des gains. Si tu es en difficulté, continue à poser des problèmes : tout n’est pas perdu.',
  position:
    'perd le fil quand la position est calme. Joue solide, sans te presser, et attends la faute adverse.',
};

const DEFEND = {
  pieces: 'Ici, tu perds surtout des pièces laissées en prise. Vérifie chacune de tes pièces avant de jouer.',
  tactique:
    'Ici, tu te fais surtout surprendre par des combinaisons. Cherche les échecs et les prises adverses avant chaque coup.',
  mat: 'Ici, le danger est sur ton roi. Roque tôt et garde un cavalier à côté.',
  occasion:
    'Ici, tu laisses surtout passer des gains. Après une erreur adverse, prends le temps de chercher la punition.',
  position:
    'Ici, tu perds surtout des positions calmes. Améliore ta pièce la moins active au lieu de forcer.',
};

/**
 * Conseils tirés du portrait. Une phrase n'apparaît que si assez de parties la soutiennent.
 * @returns {{attack: string[], defend: string[]}}
 */
export function planAgainst(portrait) {
  const attack = [];
  const defend = [];
  const { groups, phases, mistakes, lost, lostOnTime, myGroups, analysed } = portrait;

  if (mistakes.length >= ENOUGH) {
    const top = groups.find(({ group }) => group !== 'position') || groups[0];
    attack.push(
      `Ton adversaire ${ATTACK[top.group]} (${top.count} de ses ${mistakes.length} grosses erreurs, sur ${analysed} parties analysées.)`,
    );
    const worst = [...phases].sort((a, b) => b.count - a.count)[0];
    if (share(worst.count, mistakes.length) >= 0.5) {
      attack.push(
        `Ses erreurs arrivent surtout ${PHASES[worst.phase]} : ${worst.count} sur ${mistakes.length}.`,
      );
    }
  }
  if (lost >= ENOUGH && share(lostOnTime, lost) >= 0.3) {
    attack.push(
      `Ses défaites viennent souvent du temps (${lostOnTime} sur ${lost}). Joue vite et garde la position compliquée.`,
    );
  }
  // On compare chaque début à la moyenne de ce joueur : c'est l'écart qui compte, pas le résultat brut.
  for (const [systems, colour] of [
    [portrait.asWhite, 'blancs'],
    [portrait.asBlack, 'noirs'],
  ]) {
    const usual = systems.filter(({ count }) => count >= ENOUGH);
    if (!usual.length) continue;
    const total = systems.reduce((sum, { count }) => sum + count, 0);
    const mean = systems.reduce((sum, { count, score }) => sum + count * score, 0) / total;
    const describe = ({ system, score, count }) =>
      `${system} (${percent(score)} des points sur ${count} parties, contre ${percent(mean)} en moyenne avec les ${colour})`;
    const [worst] = [...usual].sort((x, y) => x.score - y.score);
    const [best] = [...usual].sort((x, y) => y.score - x.score);
    if (worst.score <= mean - 0.1)
      attack.push(`Son début le moins réussi : ${describe(worst)}. Cherche cette position.`);
    if (best.score >= mean + 0.1)
      defend.push(`Son début le plus réussi : ${describe(best)}. Prépare ta réponse.`);
  }
  const mineTotal = myGroups.reduce((sum, { count }) => sum + count, 0);
  const mineTop = myGroups.find(({ group }) => group !== 'position');
  if (mineTop && mineTotal >= ENOUGH)
    defend.unshift(`${DEFEND[mineTop.group]} (${mineTop.count} erreurs sur ${mineTotal}.)`);
  return { attack, defend };
}
