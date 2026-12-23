// Stockage sur l'appareil (IndexedDB), sous forme de paires clé / valeur. Une base par joueur.
//
// Clés utilisées. Ne pas les renommer : elles contiennent les données déjà enregistrées.
//   mois/AAAA/MM   { pgns, at }   parties d'un mois lues sur chess.com
//   mois/ajouts    { pgns, at }   parties collées à la main
//   joueur/<nom>/AAAA/MM   { pgns, at }   parties d'un adversaire suivi
//   an/<partie>    { court }      analyse Stockfish, voir compact.js (avant : { evs })
//   ordi/<partie>  partie jouée contre l'ordinateur
//   jeu            partie en cours contre l'ordinateur
//   niveau         ancien réglage du niveau (0 à 4), plus utilisé
//   force          niveau de l'ordinateur : { level, auto, losses }, voir chess/opponent.js
//   pendule        minutes par joueur contre l'ordinateur, 0 sans pendule
//   conseil        dernier groupe d'erreurs conseillé
//   rev/<exercice> révision espacée, voir progress.js
//   activite       exercices par jour, voir activity.js
//   competences    exercices réussis par faille, voir skills.js
//   avantages      plus grand avantage de chaque partie, voir chess/conversion.js
//   eclair         meilleurs scores de la série éclair
//   problemes      score, séries et problèmes déjà vus, voir problemRecord.js
//   seance/<source>   séance laissée en cours, voir savedSession.js
//   libre          position de l'échiquier libre
//   pause          date avant laquelle ne plus interroger chess.com (aussi dans localStorage, pour tous les joueurs)
import { isOwner, player } from './player.js';

// Une base par joueur. Celle du propriétaire a été créée avant le choix du pseudo : elle garde son nom.
const databaseName = () => (isOwner() ? 'echecs' : `echecs-${player().toLowerCase()}`);

const open = (name) =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('kv');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

let database = null; // ouverte au premier usage, une fois le joueur connu
function connect() {
  database ||= open(databaseName());
  database.catch(() => {}); // stockage refusé : l'appli marche, mais n'enregistre rien
  return database;
}

/** L'appareil contient-il déjà les parties du propriétaire, enregistrées avant le choix du pseudo ? */
export async function hasOwnerData() {
  try {
    const names = (await indexedDB.databases?.()) || [{ name: 'echecs' }];
    if (!names.some(({ name }) => name === 'echecs')) return false;
    const base = await open('echecs');
    const store = base.transaction('kv').objectStore('kv');
    const count = await new Promise((resolve, reject) => {
      const request = store.count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    base.close();
    return count > 0;
  } catch {
    return false;
  }
}

async function run(mode, action) {
  const store = (await connect()).transaction('kv', mode).objectStore('kv');
  return new Promise((resolve, reject) => {
    const request = action(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const storage = {
  get: (key) => run('readonly', (store) => store.get(key)).catch(() => undefined),

  set: (key, value) => run('readwrite', (store) => store.put(value, key)).catch(() => {}),

  remove: (key) => run('readwrite', (store) => store.delete(key)).catch(() => {}),

  /** Clés qui commencent par `prefix`, en entier. */
  keys: (prefix) =>
    run('readonly', (store) => store.getAllKeys(IDBKeyRange.bound(prefix, `${prefix}\uffff`))).catch(
      () => [],
    ),

  /** Toutes les paires dont la clé commence par `prefix`, rendues sans ce préfixe. */
  async all(prefix) {
    const range = IDBKeyRange.bound(prefix, `${prefix}\uffff`);
    try {
      const [keys, values] = await Promise.all([
        run('readonly', (store) => store.getAllKeys(range)),
        run('readonly', (store) => store.getAll(range)),
      ]);
      return keys.map((key, i) => [key.slice(prefix.length), values[i]]);
    } catch {
      return [];
    }
  },
};
