// Évolution dans le temps : classement par cadence, et grosses erreurs par partie.
const DAY = 24 * 3600_000;
const CHUNK = 25;

const ratingOf = (game) => +(game.side === 'w' ? game.wr : game.br) || 0;
export const paceOf = (game) => game.tc.split(' ')[0];

/**
 * Classement par cadence : un point par jour, le dernier de la journée.
 * @returns {{pace: string, points: {time: number, value: number}[], current: number, best: number, change: number|null}[]}
 */
export function ratings(games) {
  const byPace = new Map();
  for (const game of [...games].sort((a, b) => a.end - b.end)) {
    const value = ratingOf(game);
    if (!value || !game.url) continue;
    const pace = paceOf(game);
    const days = byPace.get(pace) || new Map();
    days.set(new Date(game.end).toDateString(), { time: game.end, value });
    byPace.set(pace, days);
  }
  return [...byPace]
    .map(([pace, days]) => {
      const points = [...days.values()];
      const last = points.at(-1);
      // Référence : le dernier classement connu il y a 30 jours, ou le premier de la série.
      const past = points.findLast((point) => point.time <= last.time - 30 * DAY) || points[0];
      return {
        pace,
        points,
        current: last.value,
        best: Math.max(...points.map((point) => point.value)),
        change: past === last ? null : last.value - past.value,
        since: past.time,
      };
    })
    .filter(({ points }) => points.length > 1)
    .sort((a, b) => b.points.length - a.points.length);
}

/**
 * Grosses erreurs par partie, par tranches de 25 parties, de la plus ancienne à la plus récente.
 * @param {object[]} games parties analysées, les plus récentes d'abord
 */
export function errorTrend(games, errors) {
  const chunks = [];
  for (let i = 0; i + CHUNK <= games.length; i += CHUNK) {
    const list = games.slice(i, i + CHUNK);
    const ids = new Set(list.map((game) => game.id));
    const count = errors.filter((error) => ids.has(error.game.id)).length;
    chunks.unshift({ time: list[0].end, from: list.at(-1).end, value: count / CHUNK });
  }
  return chunks;
}
