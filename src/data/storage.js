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
//   adversaire     personnage et sorte de partie choisis : { rival, rule }
//   fautes         grosses erreurs par partie, voir chess/stats.js
//   conseil        dernier groupe d'erreurs conseillé
//   rev/<exercice> révision espacée, voir progress.js
//   activite       exercices par jour, voir activity.js
//   competences    exercices réussis par faille, voir skills.js
//   avantages      plus grand avantage de chaque partie, voir chess/conversion.js
//   jour, xp       programme du jour et expérience, voir activity.js
//   jeux           records des mini-jeux, voir views/arcade.js
//   eclair         meilleurs scores de la série éclair
//   problemes      score, séries et problèmes déjà vus, voir problemRecord.js
//   seance/<source>   séance laissée en cours, voir savedSession.js
//   libre          position de l'échiquier libre
//   pause          date avant laquelle ne plus interroger chess.com (aussi dans localStorage, pour tous les joueurs)
import { isOwner, player } from './player.js';

// Une base par joueur, différente de celle de la première version (« echecs », « echecs-<pseudo> ») : elles
// peuvent partager le même téléphone. La première fois, on recopie ce que contient l'ancienne, sans y toucher.
const suffix = () => (isOwner() ? '' : `-${player().toLowerCase()}`);
const databaseName = () => `echecs2${suffix()}`;
const oldDatabaseName = () => `echecs${suffix()}`;

const open = (name) =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('kv');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const finished = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
const databaseNames = async () => ((await indexedDB.databases?.()) || []).map(({ name }) => name);

/** Ouvre la base de la version 2. À sa création, elle reçoit les parties, analyses et progrès de la première. */
async function openOwn() {
  const names = await databaseNames().catch(() => []);
  const isNew = !names.includes(databaseName());
  const base = await open(databaseName());
  if (isNew && names.includes(oldDatabaseName())) await copyOld(base).catch(() => {});
  return base;
}

async function copyOld(base) {
  const old = await open(oldDatabaseName());
  const source = old.transaction('kv').objectStore('kv');
  const [keys, values] = await Promise.all([finished(source.getAllKeys()), finished(source.getAll())]);
  old.close();
  const target = base.transaction('kv', 'readwrite');
  keys.forEach((key, i) => target.objectStore('kv').put(values[i], key));
  await new Promise((resolve, reject) => {
    target.oncomplete = resolve;
    target.onerror = target.onabort = () => reject(target.error);
  });
}

let database = null; // ouverte au premier usage, une fois le joueur connu
function connect() {
  database ||= openOwn();
  database.catch(() => {}); // stockage refusé : l'appli marche, mais n'enregistre rien
  return database;
}

/** L'appareil contient-il déjà les parties du propriétaire, enregistrées avant le choix du pseudo ? */
export async function hasOwnerData() {
  try {
    const names = await databaseNames();
    const known = ['echecs2', 'echecs'].find((name) => names.includes(name));
    if (!known) return false;
    const base = await open(known);
    const count = await finished(base.transaction('kv').objectStore('kv').count());
    base.close();
    return count > 0;
  } catch {
    return false;
  }
}

async function run(mode, action) {
  return finished(action((await connect()).transaction('kv', mode).objectStore('kv')));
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
