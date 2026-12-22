// Réglages de l'appli. C'est le premier fichier à modifier pour l'adapter à quelqu'un d'autre.

/** Pseudo chess.com dont on lit les parties. */
export const USERNAME = 'Smarter_93';

/** Premier mois proposé dans la fenêtre « Ajouter » (année, mois à partir de 0). */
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

/** « Me défendre » : parties lues, et nombre de fois où une position doit revenir (en tout, contre un ami). */
export const DEFENCE = { window: 400, minimum: 4, minimumAgainst: 2 };

/** Le moteur étudie chaque position jusqu'à cette profondeur ou cette durée (ms), au premier atteint. */
export const ANALYSIS = { depth: 16, movetime: 450 };

/** Lecture de chess.com : voir docs/ARCHITECTURE.md, « Règles de chess.com ». */
export const SYNC = {
  minInterval: 60_000, // chess.com garde sa réponse 60 s : demander plus tôt ne sert à rien
  timeout: 45_000, // une requête sans réponse est abandonnée
  retryMinutes: [1, 2, 4, 8, 15, 30], // nouveaux essais tant que l'écran reste allumé
  fillDelay: 30_000, // entre deux mois d'historique ou deux adversaires
  rivalMaxAge: 12 * 3600_000, // les parties des adversaires suivis sont relues deux fois par jour au plus
  pauseAfterRefusal: 6 * 3600_000, // après un 403 ou un 429
};

/** Adversaires suivis : les plus fréquents, dont on lit aussi les parties contre d'autres joueurs. */
export const RIVALS = { count: 4, minimumGames: 3, keptGames: 60, analysedDuels: 12, analysedOthers: 12 };

/** Bilan des erreurs : nombre de parties de blitz prises en compte, et minimum pour donner un conseil. */
export const STATS = { window: 200, minimum: 30 };
