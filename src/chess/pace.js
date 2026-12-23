// Cadence étudiée : le blitz s'il y en a assez, sinon la cadence la plus jouée. Mélanger les cadences
// fausserait le bilan, car on ne fait pas les mêmes erreurs en trois minutes et en une heure.
import { STATS } from '../config.js';
import { byDate, games } from '../state.js';
import { paceOf, ratings } from './trends.js';
import { t } from '../i18n.js';

const PHRASE = { Blitz: t`de blitz`, Rapide: t`rapides`, Bullet: t`de bullet`, Différé: t`en différé` };

const NAME = { Blitz: t`Blitz`, Rapide: t`Rapide`, Bullet: t`Bullet`, Différé: t`Différé` };

/** Cadence d'une partie, à afficher : « Blitz 5+3 ». */
export const paceName = (game) =>
  game.tc
    ?.replace(paceOf(game), (pace) => NAME[pace] ?? pace)
    .replace(/(\d+) min/, (_, count) => t`${count} min`)
    .replace(/(\d+) s/, (_, count) => t`${count} s`);

export function mainPace(list = [...games.values()]) {
  const counts = {};
  for (const game of [...list].sort(byDate).slice(0, 2 * STATS.window)) {
    if (PHRASE[paceOf(game)]) counts[paceOf(game)] = (counts[paceOf(game)] || 0) + 1;
  }
  const [most = 'Blitz'] = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  return counts.Blitz >= STATS.minimum ? 'Blitz' : most;
}

/** Suite de « parties… » : « de blitz », « rapides ». */
export const paceText = () => PHRASE[mainPace()];

export const isMainPace = (game, pace = mainPace()) => paceOf(game) === pace;

/** Classement actuel dans cette cadence, ou null. */
export function mainRating() {
  const pace = mainPace();
  return ratings([...games.values()]).find((curve) => curve.pace.startsWith(pace))?.current ?? null;
}
