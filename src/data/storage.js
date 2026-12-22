// Stockage sur l'appareil (IndexedDB), sous forme de paires clé / valeur.
//
// Clés utilisées. Ne pas les renommer : elles contiennent les données déjà enregistrées.
//   mois/AAAA/MM   { pgns, at }   parties d'un mois lues sur chess.com
//   mois/ajouts    { pgns, at }   parties collées à la main
//   joueur/<nom>/AAAA/MM   { pgns, at }   parties d'un adversaire suivi
//   an/<partie>    { evs }        analyse Stockfish
//   ordi/<partie>  partie jouée contre l'ordinateur
//   jeu            partie en cours contre l'ordinateur
//   niveau         ancien réglage du niveau (0 à 4), plus utilisé
//   force          niveau de l'ordinateur : { level, auto, losses }, voir chess/opponent.js
//   conseil        dernier groupe d'erreurs conseillé
//   rev/<exercice> révision espacée, voir progress.js
//   activite       exercices par jour, voir activity.js
//   avantages      plus grand avantage de chaque partie, voir chess/conversion.js
//   eclair         meilleurs scores de la série éclair
//   problemes      score, séries et problèmes déjà vus, voir problemRecord.js
//   pause          date avant laquelle ne plus interroger chess.com

const database = new Promise((resolve, reject) => {
  const request = indexedDB.open('echecs', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('kv');
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
database.catch(() => {}); // stockage refusé : l'appli marche, mais n'enregistre rien

async function run(mode, action) {
  const store = (await database).transaction('kv', mode).objectStore('kv');
  return new Promise((resolve, reject) => {
    const request = action(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const storage = {
  get: (key) => run('readonly', (store) => store.get(key)).catch(() => undefined),

  set: (key, value) => run('readwrite', (store) => store.put(value, key)).catch(() => {}),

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
