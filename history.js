// Historique chess.com pour la version hébergée : lit un mois à la fois et le garde sur l'appareil.
// Règles de chess.com : requêtes l'une après l'autre, cache du navigateur (ETag, gzip), et arrêt dès qu'elle refuse.
const open = new Promise((ok, ko) => {
  const r = indexedDB.open('echecs', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
open.catch(() => {});
const op = async (mode, f) => { const d = await open; return new Promise((ok, ko) => { const q = f(d.transaction('kv', mode).objectStore('kv')); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); };
export const kv = {
  get: k => op('readonly', s => s.get(k)).catch(() => undefined),
  set: (k, v) => op('readwrite', s => s.put(v, k)).catch(() => {}),
  all: async p => { const r = IDBKeyRange.bound(p, p + '\uffff'); const [k, v] = await Promise.all([op('readonly', s => s.getAllKeys(r)), op('readonly', s => s.getAll(r))]).catch(() => [[], []]); return k.map((x, i) => [x.slice(p.length), v[i]]); },
};
export const monthOf = d => `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
const PAUSE = 6 * 3600e3;
let chain = Promise.resolve();

// Rend les PGN du mois, ou lève une erreur dont le message est destiné à l'écran.
export function loadMonth(user, month) {
  const run = async () => {
    if (Date.now() < (await kv.get('pause') || 0)) throw new Error('chess.com demande de patienter. Nouvel essai dans quelques heures.');
    let r;
    try { r = await fetch(`https://api.chess.com/pub/player/${user.toLowerCase()}/games/${month}`); } catch { throw new Error('chess.com est injoignable. Vérifie ta connexion.'); }
    if (r.status === 403 || r.status === 429) { await kv.set('pause', Date.now() + PAUSE); throw new Error('chess.com demande de patienter. Nouvel essai dans quelques heures.'); }
    if (r.status === 404) return [];
    if (!r.ok) throw new Error(`chess.com a répondu par une erreur (${r.status}).`);
    const pgns = ((await r.json()).games || []).filter(g => g.pgn && g.rules === 'chess').map(g => g.pgn);
    await kv.set('mois/' + month, { pgns, at: Date.now() });
    return pgns;
  };
  const p = chain.then(run); chain = p.catch(() => {}); return p;
}
// Le mois en cours, plus le mois précédent si sa copie date d'avant sa fin.
export async function toRefresh(now = new Date()) {
  const cur = monthOf(now), first = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1), prev = monthOf(new Date(first - 864e5)), old = await kv.get('mois/' + prev);
  return old && old.at < first ? [prev, cur] : [cur];
}
