// Suites calculées d'avance (tools/make-suites.mjs) pour la fin des variantes et des exemples de leçon :
// elles s'affichent tout de suite. Au-delà, le moteur du téléphone cherche à la demande.
import { SUITES_URL } from '../config.js';
import { positionKey } from './openings.js';

let suites = null;

/** @returns {Promise<string[]|undefined>} coups qui suivent cette position */
export async function savedSuite(fen) {
  suites ||= fetch(SUITES_URL)
    .then((response) => (response.ok ? response.json() : {}))
    .catch(() => {
      suites = null; // hors ligne : nouvel essai la prochaine fois
      return {};
    });
  return (await suites)[positionKey(fen)]?.split(' ');
}
