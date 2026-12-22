// Bilan des grosses erreurs sur les dernières parties de blitz.
import { plies, review } from './analysis.js';
import { classify, conseil, GROUPE } from './bilan.js';
export const WINDOW = 200, MIN = 30;
let pre = null; // décembre 2026 déjà calculé : { empreinte de l'id : [[demi-coup, catégorie], …] }
const print = async id => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id)))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
const cache = new Map();
export const errorsOf = (g, evs) => review(g, plies(g), evs).mv.filter(m => m.mine && m.kind === 'blunder').map(m => [m.i + 1, classify(m, evs[m.i], evs[m.i + 1])]);
export async function stats(games, saved, before) {
  pre ||= await fetch('decembre.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
  const blitz = [...games.values()].filter(g => g.tc.startsWith('Blitz')).sort((a, b) => b.end - a.end).slice(0, WINDOW);
  const done = [], todo = [];
  for (const g of blitz) {
    const a = saved.get(g.id);
    if (!cache.has(g.id)) { const e = a ? errorsOf(g, a.evs) : pre[await print(g.id)]; if (e) cache.set(g.id, e); }
    if (cache.has(g.id)) done.push({ g, errs: cache.get(g.id) }); else todo.push(g);
  }
  const errs = done.flatMap(({ g, errs }) => errs.map(([ply, cat]) => ({ g, ply, cat, group: GROUPE[cat] })));
  const count = {}; for (const e of errs) count[e.group] = (count[e.group] || 0) + 1;
  return { games: done.length, todo, errs, count, advice: done.length >= MIN ? conseil(errs, before) : null };
}
