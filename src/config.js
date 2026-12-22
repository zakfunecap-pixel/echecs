// Réglages de l'appli. C'est le premier fichier à modifier pour l'adapter à quelqu'un d'autre.

/** Pseudo chess.com dont on lit les parties. */
export const USERNAME = 'Smarter_93';

/** Premier mois proposé dans la fenêtre « Ajouter » (année, mois à partir de 0). */
export const FIRST_MONTH = new Date(2025, 4, 1);

/** Bilan déjà calculé, pour ne pas tout refaire sur le téléphone. */
export const PRECOMPUTED_STATS_URL = 'data/decembre-2026.json';

/** Le moteur étudie chaque position jusqu'à cette profondeur ou cette durée (ms), au premier atteint. */
export const ANALYSIS = { depth: 16, movetime: 450 };

/** Lecture de chess.com : voir docs/ARCHITECTURE.md, « Règles de chess.com ». */
export const SYNC = {
  minInterval: 60_000, // chess.com garde sa réponse 60 s : demander plus tôt ne sert à rien
  retryMinutes: [1, 2, 4, 8], // nouveaux essais tant que l'écran reste allumé
  pauseAfterRefusal: 6 * 3600_000, // après un 403 ou un 429
};

/** Bilan des erreurs : nombre de parties de blitz prises en compte, et minimum pour donner un conseil. */
export const STATS = { window: 200, minimum: 30 };
