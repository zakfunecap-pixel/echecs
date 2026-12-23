// Joueur dont on lit les parties. Chacun a sa propre base sur l'appareil (voir storage.js) : rien ne se mélange.
//
// Gardé dans localStorage :
//   joueur    pseudo choisi
//   joueurs   { <pseudo en minuscules> : { name, since } } joueurs déjà ouverts sur cet appareil ;
//             `since` : inscription sur chess.com, pour savoir jusqu'où remonter
import { FIRST_MONTH, OWNER, SYNC } from '../config.js';

const memory = globalThis.localStorage;
const read = (key, fallback) => {
  try {
    return JSON.parse(memory.getItem(key)) ?? fallback;
  } catch {
    return fallback; // stockage refusé, ou valeur abîmée
  }
};
const write = (key, value) => {
  try {
    memory.setItem(key, JSON.stringify(value));
  } catch {
    // stockage refusé : le pseudo sera redemandé
  }
};

/** Pseudo du joueur, ou '' tant qu'il n'est pas choisi. Ne change qu'en rechargeant la page. */
let name = memory ? read('joueur', '') : OWNER;
export const player = () => name;

export const isOwner = () => name.toLowerCase() === OWNER.toLowerCase();

/** Joueurs déjà ouverts sur cet appareil. */
export const knownPlayers = () => Object.values(read('joueurs', {})).map((known) => known.name);

/** Premier mois d'historique à lire. */
export function firstMonth(now = new Date()) {
  if (isOwner()) return FIRST_MONTH;
  const oldest = new Date(now.getFullYear(), now.getMonth() - SYNC.maxMonths, 1);
  const since = new Date(read('joueurs', {})[name.toLowerCase()]?.since || 0);
  return since > oldest ? new Date(since.getFullYear(), since.getMonth(), 1) : oldest;
}

/** Enregistre le joueur. L'appelant recharge ensuite la page. */
export function choosePlayer(profile) {
  const id = profile.name.toLowerCase();
  const players = read('joueurs', {});
  write('joueurs', { ...players, [id]: { ...players[id], ...profile } });
  write('joueur', profile.name);
  name = profile.name;
}
