// Petits réglages gardés dans localStorage, sous le préfixe « v2. ».
//
// La première version de l'appli peut vivre à la même adresse, sur le même téléphone. On lit donc ses réglages
// quand la version 2 n'a pas encore les siens, sans jamais écrire dedans.
const PREFIX = 'v2.';

/** @returns {string|null} null si rien n'est gardé, ou si le stockage est refusé */
export function readLocal(key) {
  try {
    return localStorage.getItem(PREFIX + key) ?? localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** @returns {boolean} false si le stockage est refusé : le réglage tient jusqu'à la fermeture */
export function writeLocal(key, value) {
  try {
    localStorage.setItem(PREFIX + key, value);
    return true;
  } catch {
    return false;
  }
}
