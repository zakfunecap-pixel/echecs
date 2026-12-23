// Réglages de l'appli. C'est le premier fichier à modifier pour l'adapter à quelqu'un d'autre.

/**
 * Propriétaire de l'appli : le bilan précalculé est le sien, et ses données sont dans la première base créée.
 * Les autres joueurs entrent leur pseudo au premier lancement, voir data/player.js.
 */
export const OWNER = 'Smarter_93';

/** Premier mois d'historique du propriétaire (année, mois à partir de 0). */
export const FIRST_MONTH = new Date(2025, 4, 1);

/** Bilan déjà calculé, pour ne pas tout refaire sur le téléphone. */
export const PRECOMPUTED_STATS_URL = 'data/decembre-2026.json';

/** Exercices de tactique, fabriqués par tools/make-puzzles.mjs. */
export const PUZZLES_URL = 'data/exercices.json';

/** Problèmes de Lichess, triés par tools/select-problems.mjs. */
export const PROBLEMS_URL = 'data/problemes/';

/** Réserves du mode hors ligne : mêmes noms dans sw.js. En changer quand les fichiers changent. */
export const PROBLEMS_CACHE = 'problemes-1';
export const ENGINE_CACHE = 'moteur-18';
export const ENGINE_FILE = 'vendor/stockfish/stockfish.wasm';

/** Nom des ouvertures, position par position. */
export const OPENING_NAMES_URL = 'data/noms-ouvertures.json';

/** Suite des variantes et des exemples de leçon, calculée par tools/make-suites.mjs. */
export const SUITES_URL = 'data/suites.json';
export const REPLIES_URL = 'data/repliques.json';

/** « Me défendre » : parties lues, et nombre de fois où une position doit revenir (en tout, contre un ami). */
export const DEFENCE = { window: 400, minimum: 4, minimumAgainst: 2 };

/** Le moteur étudie chaque position jusqu'à cette profondeur ou cette durée (ms), au premier atteint. */
export const ANALYSIS = { depth: 16, movetime: 450 };

/** Premier avis sur toute une partie, affiché en quelques secondes pendant que l'analyse complète se fait. */
export const SKETCH = { depth: 10, movetime: 60 };

/** Parties récentes analysées d'avance, pour s'ouvrir tout de suite. */
export const AHEAD = 8;

/** Lecture de chess.com : voir docs/ARCHITECTURE.md, « Règles de chess.com ». */
export const SYNC = {
  minInterval: 60_000, // chess.com garde sa réponse 60 s : demander plus tôt ne sert à rien
  timeout: 45_000, // une requête sans réponse est abandonnée
  // Nouveaux essais tant que l'écran reste allumé. Serrés pendant 20 minutes : c'est là qu'on attend sa partie.
  retryMinutes: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 5, 10, 15, 30],
  fillDelay: 30_000, // entre deux mois d'historique ou deux adversaires
  maxMonths: 24, // historique lu au plus pour les autres joueurs
  firstMonths: 3, // mois lus d'affilée au premier lancement, tant qu'il y a peu de parties
  rivalMaxAge: 12 * 3600_000, // les parties des adversaires suivis sont relues deux fois par jour au plus
  pauseAfterRefusal: 6 * 3600_000, // après un 403 ou un 429
};

/** Adversaires suivis : les plus fréquents, dont on lit aussi les parties contre d'autres joueurs. */
export const RIVALS = { count: 4, minimumGames: 3, keptGames: 60, analysedDuels: 12, analysedOthers: 12 };

/** Bilan des erreurs : nombre de parties de blitz prises en compte, et minimum pour donner un conseil. */
export const STATS = { window: 200, minimum: 30 };

/** ms entre deux coups quand ils se déroulent tout seuls : le temps de suivre des yeux. */
export const PACE = 1400;

/** Le même temps, allongé quand un texte à lire accompagne le coup. */
export const readingTime = (text) => Math.min(4500, Math.max(PACE, 40 * text.length));
