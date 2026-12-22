// Nom de l'ouverture à chaque coup d'une partie (noms de Lichess, CC0, traduits par tools/select-openings.mjs).
import { OPENING_NAMES_URL } from '../config.js';

/** Pièces et trait suffisent : les droits au roque ne changent pas le nom. */
export const bookKey = (fen) => fen.split(' ').slice(0, 2).join(' ');

let names = null;

/** @returns {Promise<Object<string, string>>} nom par position, vide si le fichier ne se charge pas */
export async function loadBook() {
  names ||= await fetch(OPENING_NAMES_URL)
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);
  return names || {};
}

/**
 * @param {string[]} fens positions de la partie, la première avant tout coup
 * @returns {{name: string, last: number}|null} dernier nom connu, et rang de cette position
 */
export function openingAt(fens, book) {
  const last = fens.findLastIndex((fen) => book[bookKey(fen)]);
  return last < 0 ? null : { name: book[bookKey(fens[last])], last };
}
