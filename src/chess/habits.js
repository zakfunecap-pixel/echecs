// « Mon profil » : les situations où l'utilisateur se trompe plus que d'habitude, et les moments où il
// marque moins de points.
//
// Chaque coup joué est décrit par quelques traits (pièce, phase, recul…). Un trait devient une habitude
// à corriger quand son taux de grosses erreurs dépasse nettement la moyenne, sur assez de coups.
import { emit } from '../state.js';
import { isEndgame, materialBalance, plies } from './analysis.js';
import { expectedOf, pointsOf } from './repertoire.js';
import { t } from '../i18n.js';

const MINIMUM_ERRORS = 12;
const MINIMUM_LIFT = 1.2; // 20 % d'erreurs de plus que la moyenne
const MINIMUM_CERTAINTY = 2; // écarts types : en dessous, l'écart peut venir du hasard
const SESSION_GAP = 20 * 60_000; // deux parties séparées de moins de 20 min : même séance de jeu
const BATCH = 3;
const HEAD_START = 700;

const PIECES = {
  Q: { name: t`ta dame`, title: t`Tes coups de dame` },
  R: { name: t`une tour`, title: t`Tes coups de tour` },
  B: { name: t`un fou`, title: t`Tes coups de fou` },
  N: { name: t`un cavalier`, title: t`Tes coups de cavalier` },
  K: { name: t`ton roi`, title: t`Tes coups de roi` },
};
const TAKEN = { q: t`la dame`, r: t`une tour`, b: t`un fou`, n: t`un cavalier` };

/** Titre, phrase et conseil de chaque habitude. */
export const HABITS = {
  ...Object.fromEntries(
    Object.entries(PIECES).map(([letter, { name, title }]) => [
      `piece-${letter}`,
      {
        title,
        when: t`quand tu joues ${name}`,
        advice:
          letter === 'Q'
            ? t`Avant de bouger ta dame, regarde deux choses : ce qu'elle protégeait, et quelle pièce adverse peut attaquer sa nouvelle case.`
            : t`Avant de la bouger, regarde ce qu’elle protégeait, puis qui attaque sa nouvelle case.`,
      },
    ]),
  ),
  recul: {
    title: t`Tes coups en arrière`,
    when: t`quand tu recules une pièce`,
    advice: t`Reculer veut souvent dire que tu réponds à une menace. Cherche d'abord un coup qui défend ou qui contre-attaque : il est souvent meilleur.`,
  },
  prise: {
    title: t`Tes prises`,
    when: t`quand tu prends quelque chose`,
    advice: t`Avant de prendre, regarde qui peut reprendre, et ce que ta pièce ne défendra plus.`,
  },
  reponse: {
    title: t`Tes réponses à une prise`,
    when: t`juste après une prise adverse`,
    advice: t`Reprendre n’est pas obligatoire. Compare toujours deux façons de reprendre.`,
  },
  ouverture: {
    title: t`Ton début de partie`,
    when: t`dans les dix premiers coups`,
    advice: t`Révise tes variantes dans « Apprendre » : ces erreurs sont les plus faciles à éviter.`,
  },
  milieu: {
    title: t`Ton milieu de partie`,
    when: t`au milieu de la partie`,
    advice: t`C'est là qu'il faut dépenser ton temps. À chaque coup adverse, demande-toi ce qu'il attaque avant de penser à ton plan.`,
  },
  finale: {
    title: t`Tes finales`,
    when: t`en finale`,
    advice: t`Travaille la rubrique « Finales » : peu de pièces, mais chaque coup compte.`,
  },
  devant: {
    title: t`Quand tu es devant`,
    when: t`quand tu as déjà une pièce d'avance`,
    advice: t`Enlève les menaces, puis échange les pièces. Tu n’as plus besoin de compliquer.`,
  },
};

/** Traits d'un coup de l'utilisateur. */
export function traitsOf(moves, i, side) {
  const move = moves[i];
  const traits = [];
  const [letter] = move.san;
  if (PIECES[letter]) {
    traits.push(`piece-${letter}`);
    const forward = (move.to[1] - move.from[1]) * (side === 'w' ? 1 : -1);
    if (forward < 0 && letter !== 'K') traits.push('recul');
  }
  if (move.san.includes('x')) traits.push('prise');
  if (moves[i - 1]?.san.includes('x')) traits.push('reponse');
  traits.push(move.n <= 10 ? 'ouverture' : isEndgame(move.before) ? 'finale' : 'milieu');
  if (materialBalance(move.before, side) >= 3) traits.push('devant');
  return traits;
}

/** Pièce prise par l'adversaire au coup suivant, et pièce qui la prend. */
function punishmentOf(moves, i) {
  const reply = moves[i + 1];
  if (!reply?.san.includes('x')) return null;
  const taken = pieceAt(reply.before, reply.to);
  return TAKEN[taken] ? { taken, by: PIECES[reply.san[0]] ? reply.san[0] : 'P' } : null;
}

function pieceAt(fen, square) {
  const row = fen
    .split(' ')[0]
    .split('/')
    [8 - square[1]].replace(/\d/g, (digit) => ' '.repeat(digit));
  return row[square.charCodeAt(0) - 97].toLowerCase();
}

const top = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1])[0];

/**
 * @param {object[]} games parties dont les erreurs sont connues
 * @param {{game: object, ply: number}[]} errors grosses erreurs
 */
export async function habitsOf(games, errors) {
  const wrong = new Map();
  for (const { game, ply } of errors) wrong.set(game.id, (wrong.get(game.id) || new Set()).add(ply - 1));
  const counts = {}; // trait : [coups, erreurs]
  const taken = {};
  const takers = {};
  const matches = {}; // trait : erreurs « partie-demi-coup »
  let [played, missed, punished] = [0, 0, 0];

  for (const [g, game] of games.entries()) {
    if (g % BATCH === BATCH - 1) await new Promise((resolve) => setTimeout(resolve)); // laisse l'écran réagir
    const moves = plies(game);
    const bad = wrong.get(game.id);
    for (const [i, move] of moves.entries()) {
      if (move.color !== game.side) continue;
      const isError = Boolean(bad?.has(i));
      played++;
      if (isError) missed++;
      for (const trait of traitsOf(moves, i, game.side)) {
        counts[trait] ||= [0, 0];
        counts[trait][0]++;
        if (!isError) continue;
        counts[trait][1]++;
        (matches[trait] ||= new Set()).add(`${game.id}-${i + 1}`);
      }
      const punishment = isError && punishmentOf(moves, i);
      if (!punishment) continue;
      punished++;
      taken[punishment.taken] = (taken[punishment.taken] || 0) + 1;
      takers[punishment.by] = (takers[punishment.by] || 0) + 1;
    }
  }

  const mean = missed / played || 0;
  const habits = Object.entries(counts)
    .map(([key, [moves, count]]) => ({
      key,
      moves,
      count,
      rate: (100 * count) / moves,
      lift: count / moves / mean,
      certainty: (count - moves * mean) / Math.sqrt(moves * mean * (1 - mean)),
    }))
    .filter(
      ({ count, lift, certainty }) =>
        count >= MINIMUM_ERRORS && lift >= MINIMUM_LIFT && certainty >= MINIMUM_CERTAINTY,
    )
    .sort((a, b) => b.lift - a.lift);
  return {
    played,
    missed,
    mean: 100 * mean,
    habits,
    matches,
    punished,
    taken: top(taken),
    taker: top(takers),
    moments: momentsOf(games),
  };
}

/** Résultats selon le moment : après une défaite, longue séance, couleur, heure. */
export function momentsOf(games) {
  const ordered = [...games].sort((a, b) => a.end - b.end);
  const groups = {};
  const add = (key, game) => {
    groups[key] ||= { key, count: 0, points: 0, expected: 0 };
    groups[key].count++;
    groups[key].points += pointsOf(game);
    groups[key].expected += expectedOf(game);
  };
  let inRow = 0; // parties déjà jouées dans la séance
  let lost = 0; // défaites de suite
  for (const [i, game] of ordered.entries()) {
    const previous = ordered[i - 1];
    if (!previous || game.end - previous.end > SESSION_GAP) inRow = lost = 0;
    add(game.side === 'w' ? 'blancs' : 'noirs', game);
    if (inRow) add(lost ? 'apres-defaite' : 'apres-gain', game);
    if (lost >= 2) add('deux-defaites', game);
    add(inRow < 3 ? 'debut-seance' : 'longue-seance', game);
    const hour = new Date(game.end).getHours();
    add(hour < 6 ? 'nuit' : hour < 12 ? 'matin' : hour < 18 ? 'apres-midi' : 'soir', game);
    inRow++;
    lost = game.outcome === 'loss' ? lost + 1 : 0;
  }
  for (const group of Object.values(groups)) {
    group.score = group.points / group.count;
    group.expected /= group.count;
  }
  return groups;
}

export const takenName = (letter) => TAKEN[letter];
export const takerName = (letter) =>
  ({ Q: t`la dame`, R: t`une tour`, B: t`un fou`, N: t`un cavalier`, K: t`le roi`, P: t`un pion` })[letter];

// Calcul partagé par l'accueil, le profil et la séance du jour.
let latest = null;
let running = null;

/** @param {object} stats résultat de insights() */
export function habitsFrom(stats) {
  if (latest?.stats === stats) return Promise.resolve(latest.result);
  if (running?.stats === stats) return running.result;
  const unknown = new Set(stats.pending.map((game) => game.id));
  const result = habitsOf(
    stats.recent.filter((game) => !unknown.has(game.id)),
    stats.errors,
  ).then((found) => {
    latest = { stats, result: found };
    return found;
  });
  running = { stats, result };
  return result;
}

/** Dernier profil connu, ou null : le calcul part alors, et 'habits' prévient quand il est prêt. */
export function habitsSoon(stats) {
  if (stats && latest?.stats !== stats && running?.stats !== stats) {
    setTimeout(() => habitsFrom(stats).then(() => emit('habits')), HEAD_START);
  }
  return latest?.result || null;
}
