// Ajout de parties et d'analyses : met à jour l'état partagé et le stockage de l'appareil.
import { USERNAME } from '../config.js';
import { parseGame, readPaste } from '../chess/analysis.js';
import { analyses, emit, games, trainingGames } from '../state.js';
import { storage } from './storage.js';

// Signature (joueurs et coups) de chaque partie, pour repérer une partie collée puis lue sur chess.com.
const idBySignature = new Map();

function signature(game) {
  const moves = game.pgn.slice(game.pgn.lastIndexOf(']\n') + 1).replace(/\{[^}]*\}|\d+\.+|\s+/g, ''); // sans pendules, numéros ni espaces
  return [game.white, game.black, moves].join('|').toLowerCase();
}

/** Ajoute une partie à partir de son PGN. Les doublons et les variantes sont ignorés. */
export function addGame(pgn) {
  const game = parseGame(pgn, USERNAME);
  if (!game || games.has(game.id)) return;

  const key = signature(game);
  const twin = games.get(idBySignature.get(key));
  if (twin && !game.url) return;
  if (twin && !twin.url) {
    // La version de chess.com, plus complète, remplace la partie collée et garde son analyse.
    games.delete(twin.id);
    if (analyses.has(twin.id)) saveAnalysis(game.id, analyses.get(twin.id));
  }
  idBySignature.set(key, game.id);
  games.set(game.id, game);
}

/**
 * Ajoute les parties contenues dans un texte collé.
 * @returns {Promise<number>} nombre de parties ajoutées, ou -1 si rien n'est reconnu
 */
export async function addPastedGames(text) {
  const pasted = readPaste(text, USERNAME);
  if (!pasted.length) return -1;

  const before = games.size;
  pasted.forEach((game) => addGame(game.pgn));
  const added = games.size - before;
  if (added) {
    const stored = await storage.get('mois/ajouts');
    const pgns = [...(stored?.pgns || []), ...pasted.map((game) => game.pgn)];
    await storage.set('mois/ajouts', { pgns, at: Date.now() });
  }
  emit('games');
  return added;
}

export function saveAnalysis(id, analysis) {
  analyses.set(id, analysis);
  storage.set(`an/${id}`, analysis);
  emit('analysis', id);
}

export function saveTrainingGame(game) {
  trainingGames.set(game.id, game);
  storage.set(`ordi/${game.id}`, game);
}

/** Recharge tout ce qui est enregistré sur l'appareil. */
export async function loadStored() {
  for (const [id, analysis] of await storage.all('an/')) analyses.set(id, analysis);
  for (const [, month] of await storage.all('mois/')) month.pgns.forEach(addGame);
  for (const [id, game] of await storage.all('ordi/')) trainingGames.set(id, game);
}
