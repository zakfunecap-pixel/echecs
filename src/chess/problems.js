// « Problèmes » : choix du prochain problème et score personnel.
//
// Les problèmes viennent de la base de Lichess (CC0), triés par tools/select-problems.mjs. Ils sont
// rangés par tranche de 100 points de difficulté, en paquets de 1000 chargés seulement quand il le faut.
//   [identifiant, position, coups, difficulté, thèmes]
// Le premier coup est celui de l'adversaire ; la solution commence au deuxième.
import { Chess } from '../../vendor/chess.js';
import { PROBLEMS_URL } from '../config.js';
import { fromUci } from './analysis.js';
import { t } from '../i18n.js';

export const FIRST_BAND = 400;
export const LAST_BAND = 2100;
const BAND = 100;
const NEAR_BANDS = 4; // tranches les plus proches du score
const NEAR_PACKS = 5;
const WEAK_SHARE = 0.5; // part des problèmes choisis dans les points faibles, en mélange

/** Thèmes proposés : nom affiché, type d'erreur qu'ils corrigent (GROUP_NAME dans
 * mistakes.js), et idée à retenir. */
export const THEMES = {
  hangingPiece: {
    name: t`Pièce sans défense`,
    groups: ['occasion', 'pieces'],
    idea: t`Une pièce que rien ne protège se prend.`,
  },
  fork: {
    name: t`Fourchette`,
    groups: ['tactique', 'occasion'],
    idea: t`C’est une fourchette : une seule pièce attaque deux cibles à la fois.`,
  },
  pin: {
    name: t`Clouage`,
    groups: ['tactique'],
    idea: t`C’est un clouage : la pièce ne peut pas bouger sans découvrir plus important derrière elle.`,
  },
  skewer: {
    name: t`Enfilade`,
    groups: ['tactique'],
    idea: t`C’est une enfilade : la pièce attaquée doit partir, et celle de derrière tombe.`,
  },
  discoveredAttack: {
    name: t`Découverte`,
    groups: ['tactique'],
    idea: t`C’est une découverte : une pièce s’écarte et ouvre la ligne d’une autre.`,
  },
  trappedPiece: {
    name: t`Pièce piégée`,
    groups: ['pieces', 'tactique'],
    idea: t`La pièce attaquée n’a plus de case sûre où aller.`,
  },
  defensiveMove: {
    name: t`Bien défendre`,
    groups: ['pieces', 'position'],
    idea: t`Ici, la priorité était de bien défendre.`,
  },
  deflection: {
    name: t`Déviation`,
    groups: ['tactique'],
    idea: t`C’est une déviation : tu forces une pièce à quitter ce qu’elle gardait.`,
  },
  sacrifice: {
    name: t`Sacrifice`,
    groups: ['occasion'],
    idea: t`C’est un sacrifice : tu donnes du matériel, et la suite te rend plus.`,
  },
  mateIn1: { name: t`Mat en 1`, groups: ['mat'] },
  mateIn2: { name: t`Mat en 2`, groups: ['mat'] },
  mateIn3: { name: t`Mat en 3`, groups: ['mat'] },
  backRankMate: {
    name: t`Mat du couloir`,
    groups: ['mat'],
    idea: t`Le roi est coincé sur sa dernière rangée par ses propres pions.`,
  },
  kingsideAttack: { name: t`Attaque du roi`, groups: ['mat'] },
  promotion: { name: t`Promotion`, groups: ['finale'], idea: t`Le pion qui arrive au bout change tout.` },
  endgame: { name: t`Finale`, groups: ['finale'] },
};

/** Problèmes nés d'une ouverture. `tag` : nom chez Lichess ; `side` : camp de celui qui l'apprend. */
export const OPENING_THEMES = {
  sicilienne: { name: t`Sicilienne`, tag: 'Sicilian_Defense', side: 'b' },
  'gambit-dame': { name: t`Gambit dame`, tag: 'Queens_Gambit', side: 'w' },
  slave: { name: t`Slave`, tag: 'Slav_Defense', side: 'b' },
  'caro-kann': { name: t`Caro-Kann`, tag: 'Caro-Kann_Defense', side: 'b' },
  londres: { name: t`Londres`, tag: 'London_System', side: 'w' },
};

const read = async (path) => {
  const response = await fetch(`${PROBLEMS_URL}${path}.json`);
  if (!response.ok) throw new Error(t`problèmes introuvables`);
  return response.json();
};

let packs = null; // { <tranche> : nombre de paquets }
const loaded = new Map();

/** Charge un paquet, comme « 900/3 » : le quatrième de la tranche 900. */
async function loadPack(pack) {
  if (!loaded.has(pack)) {
    const rows = await read(pack);
    loaded.set(
      pack,
      rows.map(([id, fen, moves, rating, themes]) => ({
        id,
        fen,
        moves: moves.split(' '),
        rating,
        themes: themes.split(' '),
        pack,
      })),
    );
  }
  return loaded.get(pack);
}

/** Paquets d'une tranche, les premiers d'abord : ce sont ceux de la réserve hors ligne. */
const packsOf = (band) => Array.from({ length: packs[band] || 0 }, (_, i) => `${band}/${i}`);

const bandOf = (rating) => Math.min(LAST_BAND, Math.max(FIRST_BAND, Math.floor(rating / BAND) * BAND));

/** Tranches à essayer, de la plus proche du score à la plus éloignée. */
export function bandsAround(rating) {
  const start = bandOf(rating);
  const all = [];
  for (let band = FIRST_BAND; band <= LAST_BAND; band += BAND) all.push(band);
  return all.sort((a, b) => Math.abs(a - start) - Math.abs(b - start) || a - b);
}

/** Paquets gardés pour jouer sans réseau : un par tranche, et davantage autour du score. */
export async function reservePacks(rating) {
  packs ||= await read('index');
  return bandsAround(rating).flatMap((band, i) => packsOf(band).slice(0, i < NEAR_BANDS ? NEAR_PACKS : 1));
}

const isStored = async (pack) => Boolean(await globalThis.caches?.match(`${PROBLEMS_URL}${pack}.json`));

/**
 * Prochain problème, proche du score et jamais vu.
 * @param {{rating: number, seen: Set<string>, theme?: string, weakness?: string}} options
 */
export async function pickProblem({ rating, seen, theme = '', weakness = '' }, random = Math.random) {
  const wantsWeak = !theme && weakness && random() < WEAK_SHARE;
  const weakThemes = Object.keys(THEMES).filter((key) => THEMES[key].groups.includes(weakness));
  const fits = ({ id, themes }) =>
    !seen.has(id) &&
    (theme ? themes.includes(theme) : !wantsWeak || themes.some((key) => weakThemes.includes(key)));
  packs ||= await read('index');
  let failure = null;
  for (const band of bandsAround(rating)) {
    for (const pack of packsOf(band)) {
      // Réseau coupé : inutile d'attendre un échec pour chacun des paquets suivants.
      if (failure && !loaded.has(pack) && !(await isStored(pack))) continue;
      const rows = await loadPack(pack).catch((error) => {
        failure = error;
        return [];
      });
      const list = rows.filter(fits);
      if (list.length) return list[Math.floor(random() * list.length)];
    }
  }
  if (failure) throw failure;
  return null;
}

export async function findProblem({ id, pack }) {
  return (await loadPack(pack)).find((problem) => problem.id === id);
}

/** Un problème au format des exercices ; `last` est le coup de l'adversaire juste avant. */
export function toExercise({ id, fen, moves }) {
  const chess = new Chess(fen);
  const last = chess.move(fromUci(moves[0]));
  return { id, fen: chess.fen(), line: moves.slice(1), last };
}

/** Problèmes de plus en plus durs, pour la série éclair, sans ceux déjà vus (`seen`). */
export async function risingProblems(rating, count, seen = new Set(), random = Math.random) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const problem = await pickProblem({ rating: rating + i * 20, seen }, random);
    if (!problem) break;
    seen.add(problem.id);
    list.push(problem);
  }
  return list.map(toExercise);
}

/** Vitesse d'ajustement : rapide au début, le temps de trouver le bon niveau. */
const speedOf = (count) => (count < 15 ? 60 : count < 40 ? 32 : 20);

/** Nouveau score après un problème réussi ou raté, comme une partie contre un joueur de cette difficulté. */
export function rate(rating, difficulty, isSolved, count) {
  const expected = 1 / (1 + 10 ** ((difficulty - rating) / 400));
  const change = Math.round(speedOf(count) * (Number(isSolved) - expected));
  return Math.max(FIRST_BAND, rating + (change || (isSolved ? 1 : -1)));
}
