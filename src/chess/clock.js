// Ce que la pendule dit des erreurs : coups joués trop vite, retard au 20e coup, défaites au temps.
// Les temps sont lus directement dans le PGN, sans rejouer la partie.
import { t } from '../i18n.js';

/** Tranches de réflexion, en secondes. */
const BUCKETS = [
  { name: t`Moins de 2 s`, max: 2 },
  { name: t`2 à 5 s`, max: 5 },
  { name: t`5 à 10 s`, max: 10 },
  { name: t`10 à 20 s`, max: 20 },
  { name: t`Plus de 20 s`, max: Infinity },
];
const OPENING_PLIES = 16; // les huit premiers coups se jouent de mémoire
const QUICK = 4;
const MIDDLE_PLY = 39; // vingtième coup des noirs

/** @returns {{clocks: number[], base: number, spent: (i: number) => number}|null} */
export function readClocks(game) {
  const clocks = [...game.pgn.matchAll(/%clk\s+(\d+):(\d+):([\d.]+)/g)].map(
    ([, hours, minutes, seconds]) => hours * 3600 + minutes * 60 + +seconds,
  );
  const base = +(game.pgn.match(/\[TimeControl "(\d+)/) || [])[1];
  if (clocks.length < 4 || !base) return null;
  const spent = (i) => Math.max(0, (i > 1 ? clocks[i - 2] : base) - clocks[i] + game.inc);
  return { clocks, base, spent };
}

const mean = (list) => (list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : null);

/**
 * @param {object[]} games parties dont les erreurs sont connues
 * @param {{game: object, ply: number}[]} errors grosses erreurs
 */
export function clockReport(games, errors) {
  const buckets = BUCKETS.map(({ name }) => ({ name, moves: 0, errors: 0 }));
  const plyOfErrors = new Map();
  for (const { game, ply } of errors) plyOfErrors.set(game.id, [...(plyOfErrors.get(game.id) || []), ply]);

  const lead = []; // avance au 20e coup, en part du temps de départ
  const leftWhenLost = [];
  let quick = 0; // grosses erreurs jouées vite alors qu'il restait du temps
  let counted = 0;
  let timed = 0;
  let lost = 0;
  let lostOnTime = 0;

  for (const game of games) {
    const reading = readClocks(game);
    if (!reading) continue;
    timed++;
    const { clocks, base, spent } = reading;
    const first = game.side === 'w' ? 0 : 1;
    const wrong = new Set(plyOfErrors.get(game.id)?.map((ply) => ply - 1));
    for (let i = first; i < clocks.length; i += 2) {
      if (i < OPENING_PLIES) continue;
      const bucket = buckets[BUCKETS.findIndex(({ max }) => spent(i) < max)];
      bucket.moves++;
      if (!wrong.has(i)) continue;
      bucket.errors++;
      counted++;
      if (spent(i) < QUICK && clocks[i] > base / 4) quick++;
    }
    if (clocks.length > MIDDLE_PLY) {
      const [white, black] = [clocks[MIDDLE_PLY - 1], clocks[MIDDLE_PLY]];
      lead.push((game.side === 'w' ? white - black : black - white) / base);
    }
    if (game.outcome !== 'loss') continue;
    lost++;
    if (game.reason === 'temps') lostOnTime++;
    else {
      const mine = clocks.filter((_, i) => i % 2 === first);
      leftWhenLost.push(mine.at(-1) / base);
    }
  }
  return {
    games: timed,
    buckets: buckets.map((bucket) => ({
      ...bucket,
      rate: bucket.moves ? (100 * bucket.errors) / bucket.moves : 0,
    })),
    errors: counted,
    quick,
    lost,
    lostOnTime,
    lead: mean(lead),
    leftWhenLost: mean(leftWhenLost),
  };
}

/** Le conseil le plus utile, ou null si rien ne ressort. */
export function clockAdvice({ errors, quick, lost, lostOnTime, leftWhenLost }) {
  if (lost >= 10 && lostOnTime / lost >= 0.25) {
    return {
      title: t`Tu perds trop souvent au temps`,
      text: t`Joue tes huit premiers coups de mémoire, et garde une minute pour la fin. Dans une position simple, un bon coup rapide vaut mieux que le meilleur coup trop tard.`,
    };
  }
  if (errors >= 20 && quick / errors >= 0.35) {
    return {
      title: t`Tu te trompes surtout en jouant vite`,
      text: t`Ces erreurs arrivent alors qu’il te restait du temps. Avant chaque coup, prends trois secondes : quels échecs, quelles prises, quelles menaces mon adversaire aura-t-il ?`,
    };
  }
  if (leftWhenLost != null && leftWhenLost >= 0.4) {
    return {
      title: t`Tu perds avec beaucoup de temps en réserve`,
      text: t`Ce temps ne sert plus à rien une fois la partie perdue. Dépense-le dans les moments tendus : une prise possible, un roi exposé, une pièce attaquée.`,
    };
  }
  return null;
}
