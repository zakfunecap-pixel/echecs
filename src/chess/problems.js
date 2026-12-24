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

/**
 * Thèmes trop rares pour les paquets par tranche : chacun a le sien, data/problemes/theme/<clé>.json, du plus
 * facile au plus difficile, préparé par tools/select-themes.mjs. Mêmes clés que chez Lichess.
 */
export const EXTRA_THEMES = {
  attraction: {
    name: t`Attirer le roi`,
    idea: t`C’est une attraction : tu forces une pièce à venir sur une mauvaise case.`,
  },
  clearance: {
    name: t`Faire de la place`,
    idea: t`Ta pièce s’écarte pour laisser passer une autre, plus dangereuse.`,
  },
  interference: {
    name: t`Couper la ligne`,
    idea: t`Ta pièce se met entre deux pièces adverses : elles ne se protègent plus.`,
  },
  intermezzo: { name: t`Coup intermédiaire`, idea: t`Avant de reprendre, un coup plus urgent change tout.` },
  quietMove: { name: t`Coup calme`, idea: t`Ni prise ni échec : un coup calme, mais une menace imparable.` },
  xRayAttack: { name: t`Rayon X`, idea: t`Ta pièce agit à travers une pièce adverse.` },
  doubleCheck: { name: t`Double échec`, idea: t`Deux échecs à la fois : seul le roi peut bouger.` },
  capturingDefender: {
    name: t`Prendre le gardien`,
    idea: t`Tu prends la pièce qui protégeait tout, et le reste tombe.`,
  },
  exposedKing: {
    name: t`Roi à découvert`,
    idea: t`Le roi n’a plus de pions devant lui : chaque échec compte.`,
  },
  attackingF2F7: {
    name: t`Attaque sur f2 et f7`,
    idea: t`La case à côté du roi n’est gardée que par lui : c’est le point faible du début.`,
  },
  queensideAttack: { name: t`Attaque côté dame` },
  smotheredMate: {
    name: t`Mat étouffé`,
    idea: t`Le roi est enfermé par ses propres pièces : le cavalier suffit.`,
  },
  anastasiaMate: {
    name: t`Mat d’Anastasie`,
    idea: t`Le cavalier enferme le roi au bord, la tour donne le mat.`,
  },
  arabianMate: {
    name: t`Mat arabe`,
    idea: t`La tour et le cavalier, côte à côte, coincent le roi dans l’angle.`,
  },
  hookMate: {
    name: t`Mat en crochet`,
    idea: t`Tour, cavalier et pion se protègent en chaîne autour du roi.`,
  },
  bodenMate: { name: t`Mat de Boden`, idea: t`Les deux fous se croisent sur le roi.` },
  operaMate: { name: t`Mat de l’opéra`, idea: t`La tour donne le mat au fond, protégée par le fou.` },
  epauletteMate: {
    name: t`Mat des épaulettes`,
    idea: t`Les deux tours du roi lui bouchent ses propres sorties.`,
  },
  dovetailMate: {
    name: t`Mat en queue d’aronde`,
    idea: t`La dame colle au roi, et ses propres pièces bloquent les deux dernières cases.`,
  },
  mateIn4: { name: t`Mat en 4` },
  underPromotion: {
    name: t`Promotion surprise`,
    idea: t`Une dame ne suffisait pas : il fallait une autre pièce.`,
  },
  advancedPawn: {
    name: t`Pion presque arrivé`,
    idea: t`Un pion à une ou deux cases du bout vaut souvent une pièce.`,
  },
  enPassant: {
    name: t`Prise en passant`,
    idea: t`Le pion adverse vient d’avancer de deux cases : tu peux le prendre au passage.`,
  },
  castling: {
    name: t`Le roque qui gagne`,
    idea: t`Le roque met le roi à l’abri et sort la tour : ici, il gagne.`,
  },
  zugzwang: {
    name: t`Obligé de jouer`,
    idea: t`Il voudrait passer son tour, mais chaque coup abîme sa position.`,
  },
  pawnEndgame: { name: t`Finale de pions` },
  rookEndgame: { name: t`Finale de tours` },
  queenEndgame: { name: t`Finale de dames` },
  bishopEndgame: { name: t`Finale de fous` },
  knightEndgame: { name: t`Finale de cavaliers` },
  superGM: { name: t`Parties de champions` },
  equality: { name: t`Sauver la partie`, idea: t`Tu étais moins bien : ce coup remet tout à égalité.` },
};

/** Tous les thèmes, par famille, pour le menu. */
export const THEME_FAMILIES = [
  {
    key: 'tactique',
    name: t`Gagner une pièce`,
    icon: 'bolt',
    themes: [
      'hangingPiece',
      'fork',
      'pin',
      'skewer',
      'discoveredAttack',
      'trappedPiece',
      'capturingDefender',
      'xRayAttack',
    ],
  },
  {
    key: 'mat',
    name: t`Faire mat`,
    icon: 'crown',
    themes: [
      'mateIn1',
      'mateIn2',
      'mateIn3',
      'mateIn4',
      'backRankMate',
      'smotheredMate',
      'arabianMate',
      'anastasiaMate',
      'hookMate',
      'bodenMate',
      'operaMate',
      'epauletteMate',
      'dovetailMate',
    ],
  },
  {
    key: 'attaque',
    name: t`Attaquer le roi`,
    icon: 'target',
    themes: [
      'kingsideAttack',
      'queensideAttack',
      'exposedKing',
      'attackingF2F7',
      'attraction',
      'doubleCheck',
      'sacrifice',
    ],
  },
  {
    key: 'malin',
    name: t`Les coups malins`,
    icon: 'bulb',
    themes: [
      'quietMove',
      'intermezzo',
      'deflection',
      'clearance',
      'interference',
      'enPassant',
      'castling',
      'underPromotion',
      'superGM',
    ],
  },
  {
    key: 'defense',
    name: t`Se défendre`,
    icon: 'shield',
    themes: ['defensiveMove', 'equality'],
  },
  {
    key: 'finale',
    name: t`Finales`,
    icon: 'flag',
    themes: [
      'endgame',
      'pawnEndgame',
      'rookEndgame',
      'queenEndgame',
      'bishopEndgame',
      'knightEndgame',
      'promotion',
      'advancedPawn',
      'zugzwang',
    ],
  },
];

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
  const near = bandsAround(rating).flatMap((band, i) =>
    packsOf(band).slice(0, i < NEAR_BANDS ? NEAR_PACKS : 1),
  );
  return [...near, ...Object.keys(EXTRA_THEMES).map((theme) => `theme/${theme}`)]; // 4 Mo pour les 32 thèmes
}

const NEAREST = 12; // parmi les plus proches du score, le choix se fait au hasard

/** Problème d'un thème rare : le paquet du thème, au plus près du score. */
async function pickExtra(theme, rating, seen, random) {
  const left = (await loadPack(`theme/${theme}`)).filter(({ id }) => !seen.has(id));
  left.sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating));
  return left[Math.floor(random() * Math.min(NEAREST, left.length))] || null;
}

const isStored = async (pack) => Boolean(await globalThis.caches?.match(`${PROBLEMS_URL}${pack}.json`));

/**
 * Prochain problème, proche du score et jamais vu.
 * @param {{rating: number, seen: Set<string>, theme?: string, weakness?: string}} options
 */
export async function pickProblem({ rating, seen, theme = '', weakness = '' }, random = Math.random) {
  if (EXTRA_THEMES[theme]) return pickExtra(theme, rating, seen, random);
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

/** Problème du jour : le même toute la journée, un peu plus dur que le score, sans rien demander à un serveur. */
export async function dailyProblem(rating, now = Date.now()) {
  const day = Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / 86_400_000);
  packs ||= await read('index');
  const band = bandsAround(rating + 100).find((candidate) => packs[candidate]);
  const rows = await loadPack(`${band}/0`);
  return rows[(day * 7919) % rows.length];
}

/** Positions de vraies parties, une par problème, du début du premier paquet des tranches faciles. */
export async function samplePositions(count, random = Math.random) {
  packs ||= await read('index');
  const band = bandsAround(900).find((candidate) => packs[candidate]);
  const rows = [...(await loadPack(`${band}/0`))];
  return Array.from(
    { length: Math.min(count, rows.length) },
    () => rows.splice(Math.floor(random() * rows.length), 1)[0].fen,
  );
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
export async function risingProblems(
  rating,
  count,
  seen = new Set(),
  { random = Math.random, themes = [''] } = {},
) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const problem = await pickProblem(
      { rating: rating + i * 20, seen, theme: themes[Math.floor((i * themes.length) / count)] },
      random,
    );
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
