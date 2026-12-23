// Séances commencées, gardées sur l'appareil : fermer l'appli ne fait rien perdre.
//
// Clé de stockage : « seance/<source> ». Un exercice est gardé sous une forme courte, et ses coups sont
// rejoués à la reprise. Une séance finie est oubliée.
import { playLine, plies } from '../chess/analysis.js';
import { linesOf } from '../chess/openings.js';
import { language } from '../i18n.js';
import { findGame } from '../state.js';
import { storage } from './storage.js';

const KEPT_FOR = 30 * 24 * 3600_000;
const keyOf = (source) => `seance/${source}`;
const isSameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

const uciOf = ({ lan, uci = lan }) => uci;

/** Un exercice sous une forme que le stockage accepte. */
export function pack(item) {
  const { kind, id, openingId, history = [], played, move, line, error, game, ...rest } = item;
  if (kind === 'line') return { kind, id, openingId };
  return {
    ...rest,
    kind,
    id,
    line,
    start: history[0]?.before,
    history: history.map(uciOf),
    played: played && uciOf(played),
    error: error && { game: error.game.id, ply: error.ply },
    game: game?.id,
    move: Boolean(move),
  };
}

/** L'inverse de pack(). Null si la partie d'où il vient n'est plus là. */
export function unpack(item) {
  const { kind, id, openingId, start, history, played, error, game, move, ...rest } = item;
  if (kind === 'line') {
    const line = linesOf(openingId).find((candidate) => `ouv/${candidate.id}` === id);
    return line ? { kind, id, openingId, line } : null;
  }
  const source = findGame(error?.game || game);
  if ((error || game) && !source) return null;
  const found = { ...rest, kind, id, history: start ? playLine(start, history, history.length) : [] };
  if (played) [found.played] = playLine(rest.fen, [played]).map((step) => ({ ...step, uci: played }));
  if (error) found.error = { game: source, ply: error.ply };
  if (game) found.game = source;
  if (move) found.move = plies(source)[rest.ply - 1];
  return found;
}

/** @param {object} session voir views/practice.js */
export function saveSession({
  source,
  title,
  name = title,
  lessonId,
  items,
  index,
  right,
  saved,
  isFinished,
}) {
  if (isFinished) return;
  storage.set(keyOf(source), {
    at: Date.now(),
    language,
    title: name,
    lessonId,
    items: items.map(pack),
    index,
    right,
    saved: Array.from(saved, (entry) => entry && { isDone: entry.isDone, clean: entry.clean }),
  });
}

export const forgetSession = (source) => storage.remove(keyOf(source));

/** Séances trop vieilles pour être reprises. */
export async function forgetOldSessions(now = Date.now()) {
  for (const [source, kept] of await storage.all('seance/')) {
    if (!kept || now - kept.at > KEPT_FOR) forgetSession(source);
  }
}

/** Séance laissée en cours, au premier exercice qui reste à faire ; null s'il n'y en a pas. */
export async function resumeSession(source, now = Date.now()) {
  const kept = await storage.get(keyOf(source));
  if (!kept || kept.language !== language || now - kept.at > KEPT_FOR) return null;
  // La séance du jour change chaque jour : elle suit les dernières parties.
  if (source === 'jour' && !isSameDay(kept.at, now)) return null;
  const items = kept.items.map(unpack);
  const { saved } = kept;
  if (items.includes(null) || !saved.some((entry) => entry?.isDone)) return null;
  const isLeft = (i) => i < items.length && !saved[i]?.isDone;
  const index = isLeft(kept.index) ? kept.index : items.findIndex((_, i) => isLeft(i));
  if (index < 0) return null;
  return { ...kept, items, index, isResumed: true, isRestored: true };
}
