import { Chess } from './chess.js';
import { readPaste, toGame, plies, review, line, fr, label, score, pov, win } from './analysis.js';
import { analyse } from './engine.js';
import { stats, MIN } from './stats.js';
import { POURQUOI, CONTRE_D4, NOMS } from './bilan.js';
import { setupPlay } from './play.js';
import { kv, loadMonth, toRefresh } from './history.js';

const ME = 'Smarter_93', $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const games = new Map(), ordi = new Map(), saved = new Map();
let filter = 'all', shown = 60, db = null, sample = null, cur = null, loadState = 'load';
const HOSTED = !window.claude; // hors de claude.ai, l'appli lit chess.com elle-même
let sync = '';
const RES = { win: 'Gagné', loss: 'Perdu', draw: 'Nulle' };
const KIND = { best: ['Très bon coup', 'good'], ok: ['Bon coup', 'good'], inacc: ['Imprécision', 'mid'], mistake: ['Erreur', 'bad'], blunder: ['Gaffe', 'bad'] };
const local = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage plein ou absent */ } } };

fetch('pieces.svg').then(r => r.text()).then(t => {
  const d = document.createElement('div'); d.hidden = true; d.innerHTML = t.slice(t.indexOf('<svg')); document.body.append(d);
});

// ---------- Liste ----------
function drawList() {
  drawLatest();
  const all = [...games.values()].sort((a, b) => b.end - a.end), l = all.filter(g => filter === 'all' || g.outcome === filter);
  $('info').textContent = all.length ? `${l.length} partie${l.length > 1 ? 's' : ''}${sync ? '. ' + sync : ''}` : sync ? sync : loadState === 'load' ? 'Chargement de tes parties…' : loadState === 'err' ? 'Tes parties n\'ont pas pu être chargées. Vérifie ta connexion, puis rouvre l\'appli.' : 'Aucune partie pour l\'instant. Touche « Ajouter » pour importer celles du mois.';
  $('rows').innerHTML = rowsHtml(l.slice(0, shown));
  $('more').hidden = l.length <= shown;
}
let progress = null; // { id, i, n } de l'analyse en arrière-plan
const newest = () => [...games.values()].reduce((a, g) => !a || g.end > a.end ? g : a, null);
function drawLatest() {
  const g = HOSTED && newest(); $('latest').hidden = !g; if (!g) return;
  const a = saved.get(g.id), when = new Date(g.end), day = when.toDateString() === new Date().toDateString() ? 'aujourd\'hui' : 'le ' + when.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  const text = a ? review(g, plies(g), a.evs).why.slice(0, 2).join(' ') : progress?.id === g.id ? `Analyse en cours : ${Math.round(100 * progress.i / progress.n)} %` : 'Touche pour lancer l\'analyse.';
  $('lastGame').innerHTML = `<small>Ta dernière partie, ${day} à ${when.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small><strong><span class="res ${g.outcome}">${RES[g.outcome]}</span> ${esc(g.opp)}</strong><span class="t">${esc(text)}</span>`;
  $('lastGame').onclick = () => { location.hash = 'g-' + g.id; };
}
$('rows').onclick = e => { const b = e.target.closest('.row'); if (b) location.hash = 'g-' + b.dataset.id; };
$('more').onclick = () => { shown += 60; drawList(); };
$('tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; filter = b.dataset.f; shown = 60; for (const x of $('tabs').children) x.setAttribute('aria-pressed', x === b); drawList(); };
$('back').onclick = () => { location.hash = cur ? from : ''; };

// ---------- Partie ----------
const rowsHtml = l => l.map(g => `<button class="row" data-id="${esc(g.id)}"><span class="res ${g.outcome}">${RES[g.outcome]}</span><span><strong>${esc(g.opp)} ${g.oppElo ? '(' + esc(g.oppElo) + ')' : ''}</strong><small>${esc(g.opening || 'Ouverture inconnue')}</small></span><span class="r">${g.end ? new Date(g.end).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : ''}<br>${esc(g.tc)}</span></button>`).join('');
let bg = { stop: true }, listScroll = 0, from = '', prevHash = '', wantPly = null;
function route() {
  const errors = location.hash === '#erreurs', playing = location.hash === '#jouer'; $('errors').hidden = !errors; $('play').hidden = !playing;
  const id = (location.hash.match(/^#g-([\w-]+)$/) || [])[1], g = id && (games.get(id) || ordi.get(id));
  $('toast').hidden = true;
  if (g && cur?.g.id === id) return;
  if (cur) cur.stop = true;
  if (!g) {
    cur = null; $('list').hidden = errors || playing; $('game').hidden = $('nav').hidden = true; $('back').hidden = !errors && !playing; $('add').hidden = $('goPlay').hidden = errors || playing; $('title').textContent = errors ? 'Mes erreurs' : playing ? 'Jouer' : 'Mes parties';
    if (playing) { scrollTo(0, 0); drawOrdi(); play.resume(); return; }
    if (errors) { scrollTo(0, 0); drawErrors(); } else { drawList(); scrollTo(0, listScroll); drawErrors(); }
    background(); return;
  }
  if (!$('list').hidden) listScroll = scrollY;
  from = { '#erreurs': 'erreurs', '#jouer': 'jouer' }[prevHash] || (ordi.has(id) ? 'jouer' : '');
  const ps = plies(g);
  const c = cur = { g, ps, ply: ps.length, evs: null, rv: null, ln: null, stop: false };
  $('list').hidden = $('add').hidden = $('goPlay').hidden = $('errors').hidden = true; $('game').hidden = $('nav').hidden = $('back').hidden = false;
  $('title').textContent = `${RES[g.outcome]} contre ${g.opp}`;
  $('link').hidden = !/^https:\/\/www\.chess\.com\//.test(g.url); if (!$('link').hidden) $('link').href = g.url;
  $('why').innerHTML = $('errs').innerHTML = ''; $('curve').hidden = true; scrollTo(0, 0);
  const a = saved.get(id) || (HOSTED ? null : local.get('an-' + id));
  const ply = wantPly; wantPly = null; c.want = ply;
  if (a?.evs?.length === ps.length + 1) done(c, a.evs, a.claude); else { bg.stop = true; start(c); }
  drawMoves(); draw();
}
function positions(ps) {
  const fens = [ps[0]?.before || new Chess().fen(), ...ps.map(p => p.after)], f = new Chess(fens.at(-1));
  return { fens, end: f.isCheckmate() ? { mate: f.turn() === 'w' ? -1 : 1 } : f.isStalemate() || f.isInsufficientMaterial() ? { cp: 0 } : null };
}
async function start(c) {
  $('prog').hidden = false; $('prog').querySelector('span').textContent = 'Le moteur démarre…'; $('prog').querySelector('i').style.width = 0;
  const { fens, end } = positions(c.ps);
  try {
    const evs = await analyse(fens, end, (i, n) => { if (cur !== c) return; $('prog').querySelector('span').textContent = `Analyse en cours : ${i} positions sur ${n}`; $('prog').querySelector('i').style.width = 100 * i / n + '%'; }, () => c.stop);
    if (!evs) return;
    keep(c.g.id, { evs });
    if (cur === c) { done(c, evs); drawMoves(); draw(); }
  } catch (e) {
    if (cur === c) { $('prog').querySelector('span').innerHTML = `L'analyse s'est arrêtée (${esc(e.message)}). <button id="retry">Réessayer</button>`; $('retry').onclick = () => start(c); }
  }
}
const writes = {};
function keep(id, a) {
  saved.set(id, a); if (HOSTED) kv.set('an/' + id, a); else local.set('an-' + id, a);
  if (db) writes[id] = (writes[id] || Promise.resolve()).then(() => db.doc('analyses/' + id).set({ json: JSON.stringify(a) })).catch(() => {});
}
function done(c, evs, claudeText) {
  c.evs = evs; c.rv = review(c.g, c.ps, evs); $('prog').hidden = true;
  const { rv, g } = c; if (c.want != null) c.ply = c.want; else if (rv.key) c.ply = rv.key.i + 1;
  $('why').innerHTML = `<h2>${g.outcome === 'loss' ? 'Pourquoi tu as perdu' : g.outcome === 'win' ? 'Ce qu\'il faut retenir' : 'Pourquoi ça finit en nulle'}</h2>${rv.why.map(t => `<p>${esc(t)}</p>`).join('')}
  <div class="nums"><div><b>${rv.acc} %</b><span>ta précision</span></div><div><b>${rv.oppAcc} %</b><span>la sienne</span></div><div><b>${rv.errs.length}</b><span>erreur${rv.errs.length > 1 ? 's' : ''} de ta part</span></div></div>
  <button id="ask" hidden>Demander une explication à Claude</button><p id="claude"></p>`;
  $('claude').textContent = claudeText || ''; $('ask').hidden = !sample || !!claudeText; $('ask').onclick = () => ask(c);
  $('errs').innerHTML = rv.errs.length ? '<h2>Tes erreurs</h2>' + rv.errs.map(m => `<button class="er" data-i="${m.i + 1}"><strong><span class="${KIND[m.kind][1]}">${KIND[m.kind][0]}</span> : ${esc(label(m))}</strong>${esc(m.text)}</button>`).join('') : '';
  $('curve').hidden = false; drawCurve();
}
$('errs').onclick = e => { const b = e.target.closest('.er'); if (b) { go(+b.dataset.i); $('board').scrollIntoView({ block: 'center' }); } };

async function ask(c) {
  const b = $('ask'), { rv, g, evs } = c; b.disabled = true; b.textContent = 'Claude réfléchit…';
  const facts = rv.errs.map(m => `- ${label(m)} (${m.phase}${m.spent != null ? `, joué en ${Math.round(m.spent)} s, ${Math.round(m.clock)} s restantes` : ''}). FEN avant : ${m.before}. Éval avant ${score(evs[m.i], g.side)}, après ${score(evs[m.i + 1], g.side)}. Meilleur : ${line(m.before, evs[m.i].pv, 6).map(x => fr(x.san)).join(' ')}. Punition : ${line(m.after, evs[m.i + 1].pv, 6).map(x => fr(x.san)).join(' ')}.`).join('\n');
  const q = `Tu es un entraîneur d'échecs. Explique en français simple, en tutoyant, à ce joueur (${(g.side === 'w' ? g.wr : g.br) || '?'} Elo, ${g.side === 'w' ? 'blancs' : 'noirs'}) ${g.outcome === 'loss' ? 'pourquoi il ou elle a perdu' : 'ce qu\'il faut retenir de'} cette partie. Appuie-toi uniquement sur les calculs de Stockfish ci-dessous, n'invente aucune variante. Notation française (R D T F C). Texte brut sans Markdown, 150 mots au plus : l'idée générale, le moment clé et le motif tactique ou stratégique, puis une habitude concrète à travailler. N'utilise aucun pronom genré pour désigner la personne.\n\nOuverture : ${g.opening}. Cadence : ${g.tc}. Fin : ${g.reason || g.outcome}.\nCoups : ${c.ps.map(p => (p.color === 'w' ? p.n + '. ' : '') + fr(p.san)).join(' ')}\nErreurs (éval du point de vue du joueur) :\n${facts || 'aucune grosse erreur'}`;
  try {
    const r = await sample(q, { onText: ({ text }) => { if (cur === c) $('claude').textContent = text; } });
    keep(g.id, { evs, claude: r.text }); if (cur === c) { $('claude').textContent = r.text; b.hidden = true; }
  } catch (e) {
    if (cur !== c) return; b.disabled = false; b.textContent = 'Demander une explication à Claude';
    $('claude').textContent = e?.code === 'rate_limited' ? 'Limite atteinte pour le moment. Réessaie plus tard.' : 'Claude n\'a pas pu répondre. L\'analyse du moteur reste valable.';
  }
}

// ---------- Dessin ----------
const use = p => `<svg viewBox="0 0 40 40"><use href="#${p}"/></svg>`;
function board(fen, hl, bad, arrow, el = $('board'), flip = cur.g.side === 'b') {
  const sq = [];
  fen.split(' ')[0].split('/').forEach((r, y) => { let x = 0; for (const ch of r) { if (+ch) x += +ch; else { sq[y * 8 + x] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toLowerCase(); x++; } } });
  let h = '';
  for (let i = 0; i < 64; i++) {
    const k = flip ? 63 - i : i, x = k % 8, y = k >> 3, name = 'abcdefgh'[x] + (8 - y);
    h += `<div data-s="${name}" class="${(x + y) % 2 ? 'd' : ''}${hl?.includes(name) ? ' hl' + (bad ? ' bad' : '') : ''}">${i % 8 ? '' : `<em class="k">${8 - y}</em>`}${i > 55 ? `<em class="f">${'abcdefgh'[x]}</em>` : ''}${sq[k] ? use(sq[k]) : ''}</div>`;
  }
  if (arrow) {
    const P = s => { let x = s.charCodeAt(0) - 97, y = 8 - s[1]; if (flip) { x = 7 - x; y = 7 - y; } return [x + .5, y + .5]; };
    const [a, b] = P(arrow.from), [c, d] = P(arrow.to), L = Math.hypot(c - a, d - b), ux = (c - a) / L, uy = (d - b) / L, ex = c - ux * .42, ey = d - uy * .42;
    h += `<svg viewBox="0 0 8 8"><g fill="#00a896" stroke="#00a896" opacity=".88"><line x1="${a + ux * .25}" y1="${b + uy * .25}" x2="${ex}" y2="${ey}" stroke-width=".17"/><path stroke="none" d="M${c - ux * .02} ${d - uy * .02}L${ex - uy * .25} ${ey + ux * .25}L${ex + uy * .25} ${ey - ux * .25}Z"/></g></svg>`;
  }
  el.innerHTML = h;
}
const clock = s => s == null ? '' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function draw() {
  const c = cur, { g, ps, rv, evs } = c, i = c.ply, m = rv ? rv.mv[i - 1] : ps[i - 1];
  const clk = col => { for (let k = i - 1; k >= 0; k--) if (ps[k].color === col) return clock(ps[k].clock); return ''; };
  const pl = col => `<span>${esc(col === 'w' ? g.white : g.black)} <small>${esc(col === 'w' ? g.wr : g.br)}</small></span><time>${clk(col)}</time>`;
  $('pTop').innerHTML = pl(g.side === 'w' ? 'b' : 'w'); $('pBot').innerHTML = pl(g.side);
  if (c.ln) {
    const { ln, k, fen, name } = c.ln, s = ln[k - 1];
    board(s ? s.after : fen, s && [s.from, s.to], false, ln[k]);
    $('verdict').innerHTML = `<h2>${name}</h2><p>${ln.map((x, j) => j === k - 1 ? `<strong>${esc(fr(x.san))}</strong>` : esc(fr(x.san))).join(' ')}</p><p>Avance avec les flèches pour voir la suite.</p><button id="quit">Revenir à la partie</button>`;
    $('quit').onclick = () => { c.ln = null; draw(); };
  } else {
    const bad = rv && m && /mistake|blunder/.test(m.kind);
    board(m ? m.after : ps[0]?.before || new Chess().fen(), m && [m.from, m.to], bad);
    if (!m) $('verdict').innerHTML = '<h2>Position de départ</h2>';
    else if (!rv) $('verdict').innerHTML = `<h2>${esc(label(m))}</h2>`;
    else {
      const [t, k] = KIND[m.kind], has = m.text && evs[m.i].pv.length;
      $('verdict').innerHTML = `<h2>${esc(label(m))} <span class="${k}">${t}</span></h2><p>${esc(m.text || (evs[m.i].best === m.uci ? 'C\'est le coup choisi par le moteur.' : 'Rien à redire.'))}</p>${has ? `<div class="two"><button id="bBest">Meilleur coup</button>${evs[m.i + 1].pv.length ? '<button id="bPun">La punition</button>' : ''}${m.mine ? '<button id="bRe" class="wide">Rejouer cette position contre l\'ordinateur</button>' : ''}</div>` : ''}`;
      if (has) $('bBest').onclick = () => { c.ln = { name: 'Le meilleur coup', fen: m.before, ln: line(m.before, evs[m.i].pv), k: 0 }; draw(); };
      if ($('bRe')) $('bRe').onclick = () => { play.begin({ fen: m.before, side: g.side, name: `position du coup ${m.n} contre ${g.opp}` }); location.hash = 'jouer'; };
      if ($('bPun')) $('bPun').onclick = () => { c.ln = { name: 'La punition', fen: m.after, ln: line(m.after, evs[m.i + 1].pv), k: 0 }; draw(); };
    }
  }
  const e = evs?.[c.ln ? (c.ln.name === 'La punition' ? i : i - 1) : i], bar = $('bar');
  bar.hidden = !e; if (e) { bar.firstElementChild.style.width = win(e) + '%'; bar.lastElementChild.textContent = score(e); bar.className = win(e) > 50 ? 'w' : ''; }
  for (const b of $('moves').querySelectorAll('button')) b.setAttribute('aria-current', +b.dataset.i === i);
  $('nav').querySelector('.err').disabled = !rv?.errs.length;
  const dot = document.getElementById('dot'); if (dot && evs) { dot.setAttribute('cx', dot.dataset.w * i / Math.max(1, ps.length)); dot.setAttribute('cy', 10 + 110 * (1 - pov(evs[i], g.side) / 100)); }
}
function drawMoves() {
  const { ps, rv } = cur; let h = '';
  ps.forEach((p, i) => { if (p.color === 'w') h += `<span>${p.n}.</span>`; else if (!i) h += `<span>${p.n}.</span><span></span>`; const k = rv?.mv[i].kind; h += `<button data-i="${i + 1}">${esc(fr(p.san))}${k && KIND[k][1] !== 'good' ? ` <span class="${KIND[k][1]}">${{ inacc: '?!', mistake: '?', blunder: '??' }[k]}</span>` : ''}</button>`; });
  $('moves').innerHTML = h;
}
$('moves').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
function drawCurve() {
  const c = cur; if (!c?.evs) return;
  const W = $('svg').clientWidth || 340, n = Math.max(1, c.ps.length), X = i => W * i / n, Y = i => 10 + 110 * (1 - pov(c.evs[i], c.g.side) / 100);
  const pts = c.evs.map((_, i) => X(i).toFixed(1) + ' ' + Y(i).toFixed(1)).join('L');
  $('svg').setAttribute('viewBox', `0 0 ${W} 130`);
  $('svg').innerHTML = `<path d="M0 65L${pts}L${W} 65Z" fill="var(--soft)"/><line x2="${W}" y1="65" y2="65" stroke="var(--mut)" stroke-dasharray="3 4"/><path d="M${pts}" fill="none" stroke="var(--ink)" stroke-width="2"/>${c.rv.errs.map(m => `<circle cx="${X(m.i + 1)}" cy="${Y(m.i + 1)}" r="4" fill="var(--bad)"/>`).join('')}<circle id="dot" data-w="${W}" r="7" fill="var(--yel)" stroke="#25141a" stroke-width="2"/>`;
}
const ro = new ResizeObserver(() => { if (cur?.evs) { drawCurve(); draw(); } }); ro.observe($('svg'));
$('svg').onpointerdown = $('svg').onpointermove = e => { if (e.type === 'pointermove' && !e.buttons) return; const r = $('svg').getBoundingClientRect(); go(Math.round((e.clientX - r.left) / r.width * cur.ps.length)); };
function go(i) { cur.ln = null; cur.ply = Math.max(0, Math.min(cur.ps.length, i)); draw(); }
function nav(n) {
  if (!cur) return;
  if (cur.ln && n !== 'err') { const L = cur.ln, z = L.ln.length; L.k = n === 'first' ? 0 : n === 'last' ? z : Math.max(0, Math.min(z, L.k + (n === 'next' ? 1 : -1))); return draw(); }
  if (n === 'err') { const e = cur.rv?.errs || []; if (e.length) go((e.find(m => m.i + 1 > cur.ply) || e[0]).i + 1); return; }
  go(n === 'first' ? 0 : n === 'last' ? cur.ps.length : cur.ply + (n === 'next' ? 1 : -1));
}
$('nav').onclick = e => { const b = e.target.closest('button'); if (b) nav(b.dataset.n); };
addEventListener('keydown', e => { if (e.target.closest('textarea,select')) return; if (e.key === 'ArrowLeft') nav('prev'); if (e.key === 'ArrowRight') nav('next'); });

// ---------- Jouer ----------
const drawOrdi = () => { const l = [...ordi.values()].sort((a, b) => b.end - a.end).slice(0, 30); $('oTitle').hidden = !l.length; $('oRows').innerHTML = rowsHtml(l); };
const play = setupPlay({ $, esc, board, me: ME, stopBackground: () => { bg.stop = true; }, onEnd: g => { ordi.set(g.id, g); kv.set('ordi/' + g.id, g); drawOrdi(); } });
$('goPlay').onclick = () => { location.hash = 'jouer'; };
$('oRows').onclick = $('rows').onclick;

// ---------- Mes erreurs ----------
let seq = 0;
const pct = (n, t) => Math.round(100 * n / Math.max(1, t));
async function drawErrors() {
  const my = ++seq, before = HOSTED ? await kv.get('conseil') : local.get('conseil');
  const s = await stats(games, saved, before); if (my !== seq) return;
  const a = s.advice; if (a && a.groupe !== before) { if (HOSTED) kv.set('conseil', a.groupe); else local.set('conseil', a.groupe); }
  $('tip').hidden = !games.size; $('tip').innerHTML = a ? `<strong>Ton erreur n° 1 : ${esc(NOMS[a.groupe].toLowerCase())}</strong><span>Vois l'ouverture et la défense à apprendre</span>` : '<strong>Mes erreurs les plus fréquentes</strong><span>Et les ouvertures à apprendre</span>';
  if ($('errors').hidden) return;
  $('todo').hidden = !s.todo.length;
  $('todo').textContent = s.todo.length ? `${s.todo.length} partie${s.todo.length > 1 ? 's' : ''} de blitz à analyser. Garde l'appli ouverte, le bilan se complète tout seul.` : '';
  if (!a) { $('bilan').innerHTML = `<h2>Bilan en préparation</h2><p>Il faut au moins ${MIN} parties de blitz analysées. Il y en a ${s.games} pour l'instant.</p>`; $('learn').innerHTML = ''; learnKey = ''; return; }
  const rows = Object.entries(s.count).sort((x, y) => (x[0] === 'position') - (y[0] === 'position') || y[1] - x[1]), max = Math.max(...rows.map(x => x[1]));
  $('bilan').innerHTML = `<h2>${esc(NOMS[a.groupe])}</h2><p>C'est ton erreur la plus fréquente : ${a.n} fois sur ${s.errs.length} grosses erreurs, dans tes ${s.games} dernières parties de blitz analysées.</p>
    <div class="bars">${rows.map(([k, n]) => `<div><span>${esc(NOMS[k])}</span><b>${n}</b><i class="${k === a.groupe ? 'top' : ''}" style="width:${100 * n / max}%"></i></div>`).join('')}</div>
    <h2>Exemples récents</h2>${s.errs.filter(e => e.group === a.groupe).slice(0, 5).map(e => { const p = plies(e.g)[e.ply - 1]; return `<button class="er" data-id="${esc(e.g.id)}" data-ply="${e.ply}"><strong>${esc(label(p))}</strong>contre ${esc(e.g.opp)}, le ${new Date(e.g.end).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</button>`; }).join('')}`;
  if (learnKey !== a.groupe) { learnKey = a.groupe; drawLearn(a); }
}
let learnKey = '';
$('tip').onclick = () => { location.hash = 'erreurs'; };
$('bilan').onclick = e => { const b = e.target.closest('.er'); if (b) { wantPly = +b.dataset.ply; location.hash = 'g-' + b.dataset.id; } };
function drawLearn(a) {
  const L = [['Avec les blancs', a.blancs, false], ['Avec les noirs, contre e4', a.noirs, true], ['Avec les noirs, contre d4', CONTRE_D4, true]];
  $('learn').innerHTML = `<h2>À apprendre</h2><p>${esc(POURQUOI[a.groupe])} C'est un conseil d'entraînement, pas une garantie de résultat.</p><div class="les">${L.map(([t, [n]], i) => `<article data-i="${i}"><small>${t}</small><h3>${esc(n)}</h3><div class="bd" role="img" aria-label="Échiquier : ${esc(n)}"></div><p class="mv"></p><div class="two"><button data-s="-1">Coup précédent</button><button data-s="1" class="main">Coup suivant</button><button data-go class="wide">Jouer cette ouverture contre l'ordinateur</button></div></article>`).join('')}</div>`;
  L.forEach(([, [nom, san], flip], i) => {
    const el = $('learn').querySelector(`[data-i="${i}"]`), g = new Chess(), ms = san.split(' ').map(x => g.move(x)); let k = 0;
    const show = () => {
      const m = ms[k - 1]; board(m ? m.after : new Chess().fen(), m && [m.from, m.to], false, ms[k], el.querySelector('.bd'), flip);
      el.querySelector('.mv').innerHTML = ms.map((x, j) => (j % 2 ? '' : `${j / 2 + 1}. `) + (j === k - 1 ? `<strong>${esc(fr(x.san))}</strong>` : esc(fr(x.san)))).join(' ');
      const [p, n] = el.querySelectorAll('button'); p.disabled = !k; n.disabled = k === ms.length;
    };
    el.onclick = e => { const b = e.target.closest('button'); if (b && 'go' in b.dataset) { play.begin({ side: flip ? 'b' : 'w', book: san.split(' '), name: nom }); location.hash = 'jouer'; } else if (b) { k = Math.max(0, Math.min(ms.length, k + +b.dataset.s)); show(); } };
    show();
  });
}
// Analyse en arrière-plan des parties de blitz récentes, interrompue dès qu'une partie est ouverte.
async function background() {
  if (!bg.stop || !games.size || !$('play').hidden) return; const me = bg = { stop: false };
  try {
    for (;;) {
      const { todo } = await stats(games, saved), n = newest(), g = HOSTED && n && !saved.has(n.id) && Date.now() - n.end < 48 * 3600e3 ? n : todo[0];
      if (!g || me.stop || cur || !$('play').hidden) break;
      const { fens, end } = positions(plies(g)), evs = await analyse(fens, end, (i, n) => { progress = { id: g.id, i, n }; if (!cur && i % 4 === 0 && newest()?.id === g.id) drawLatest(); }, () => me.stop || !!cur || !$('play').hidden || document.hidden);
      if (!evs) break;
      keep(g.id, { evs }); if (!cur) { drawLatest(); await drawErrors(); }
    }
  } catch { /* le moteur n'a pas démarré : nouvel essai au prochain passage */ }
  me.stop = true;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && !cur) background(); });

// ---------- Ajout ----------
const arch = () => { $('arch').href = `https://api.chess.com/pub/player/${ME.toLowerCase()}/games/${$('month').value}`; };
$('month').onchange = arch;
const close = () => { $('dlg').hidden = true; $('add').focus(); };
$('close').onclick = close;
$('dlg').onclick = e => { if (e.target === $('dlg')) close(); };
$('dlg').onkeydown = e => { if (e.key === 'Escape') close(); };
$('add').onclick = () => {
  const now = new Date(), o = [];
  for (let d = new Date(now.getFullYear(), now.getMonth(), 1); d >= new Date(2025, 4, 1); d.setMonth(d.getMonth() - 1)) o.push(`<option value="${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}">${d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</option>`);
  $('month').innerHTML = o.join(''); arch(); $('msg').textContent = ''; $('dlg').hidden = false; $('month').focus();
};
$('load').onclick = async () => {
  $('load').disabled = true; $('msg').textContent = 'Chargement…';
  try { const n = games.size; (await loadMonth(ME, $('month').value)).forEach(put); $('msg').textContent = `${games.size - n} nouvelle${games.size - n > 1 ? 's' : ''} partie${games.size - n > 1 ? 's' : ''}.`; drawList(); } catch (e) { $('msg').textContent = e.message; }
  $('load').disabled = false;
};
async function addPaste(text) {
  const l = readPaste(text, ME); if (!l.length) return -1;
  const n = games.size; l.forEach(g => put(g.pgn)); const k = games.size - n;
  if (k) { const old = await kv.get('mois/ajouts'); await kv.set('mois/ajouts', { pgns: [...(old?.pgns || []), ...l.map(g => g.pgn)], at: Date.now() }); bg.stop = true; }
  if (!cur) route(); return k;
}
$('clip').onclick = async () => {
  let t = ''; try { t = await navigator.clipboard.readText(); } catch { /* refusé : on ouvre la fenêtre de collage */ }
  const n = t ? await addPaste(t) : -1;
  if (n < 0) { $('add').click(); $('msg').textContent = 'Dans chess.com, ouvre la partie, touche Partager puis copie le PGN. Colle-le ici.'; } else if (!n) { sync = 'Cette partie est déjà dans la liste'; drawList(); }
};
$('save').onclick = async () => {
  if (HOSTED) { const n = await addPaste($('paste').value); $('msg').textContent = n < 0 ? 'Aucune partie reconnue. Copie bien tout le PGN.' : `${n} partie${n > 1 ? 's ajoutées' : ' ajoutée'}.`; if (n >= 0) $('paste').value = ''; return; }
  const l = readPaste($('paste').value, ME), fresh = l.filter(g => !games.has(g.id));
  if (!l.length) { $('msg').textContent = 'Aucune partie reconnue. Copie bien tout le texte de la page.'; return; }
  $('save').disabled = true; let failed = false;
  for (const g of fresh) games.set(g.id, g);
  // Un document par paquet de 50 parties : « packs/<id> » = { pgns: [...] }
  for (let i = 0; i < fresh.length; i += 50) {
    $('msg').textContent = 'Enregistrement…';
    try { await db.doc(`packs/ajout-${Date.now()}-${i}`).set({ pgns: fresh.slice(i, i + 50).map(g => g.pgn) }); } catch { failed = true; }
  }
  if (failed) local.set('games', [...games.values()].slice(-300).map(g => g.pgn));
  $('save').disabled = false; $('paste').value = '';
  $('msg').textContent = `${fresh.length} partie${fresh.length > 1 ? 's ajoutées' : ' ajoutée'}.${failed ? ' Elles sont gardées sur cet appareil seulement.' : ''}`; drawList();
};

// ---------- Démarrage ----------
// Une partie collée sans lien chess.com cède la place à la même partie venue de l'historique.
const sign = g => [g.white, g.black, g.pgn.slice(g.pgn.lastIndexOf(']\n') + 1).replace(/\{[^}]*\}|\d+\.+|\s+/g, '')].join('|').toLowerCase(), seen = new Map();
const put = pgn => {
  const g = toGame(pgn, ME); if (!g || games.has(g.id)) return;
  const k = sign(g), twin = games.get(seen.get(k));
  if (twin && !g.url) return;
  if (twin && !twin.url) { games.delete(twin.id); if (saved.has(twin.id)) keep(g.id, saved.get(twin.id)); }
  seen.set(k, g.id); games.set(g.id, g);
};
// chess.com publie une partie avec un délai variable. On demande donc à chaque retour dans l'appli,
// puis encore quelques fois, de plus en plus espacées, tant que l'écran reste allumé.
const EVERY = 60e3, RETRY = [1, 2, 4, 8]; // chess.com garde sa réponse 60 s : demander plus tôt ne sert à rien
let last = 0, tries = 0, timer = 0, fetching = false;
async function refresh(again) {
  if (!again) tries = 0;
  clearTimeout(timer);
  if (fetching) return;
  const wait = last + EVERY - Date.now();
  if (wait > 0) { timer = setTimeout(() => refresh(true), wait); return; }
  last = Date.now(); fetching = true; sync = 'Recherche de nouvelles parties…'; $('check').disabled = true; if (!cur) drawList();
  let ok = true;
  const before = new Set(games.keys());
  try { for (const m of await toRefresh()) (await loadMonth(ME, m)).forEach(put); } catch (e) { sync = e.message; ok = false; }
  fetching = false; $('check').disabled = false;
  const fresh = [...games.values()].filter(g => !before.has(g.id)).sort((a, b) => b.end - a.end);
  if (ok) sync = `${fresh.length ? `${fresh.length} nouvelle${fresh.length > 1 ? 's' : ''}` : 'Rien de nouveau'}, vérifié à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  if (fresh.length) { bg.stop = true; if (before.size && (cur || !$('play').hidden || !$('errors').hidden)) toast(fresh[0]); }
  if (!cur && $('play').hidden) route();
  if (ok && !document.hidden && tries < RETRY.length) timer = setTimeout(() => refresh(true), RETRY[tries++] * 60e3);
}
function toast(g) {
  $('toast').textContent = `Nouvelle partie : ${RES[g.outcome].toLowerCase()} contre ${g.opp}. Voir l'analyse`; $('toast').hidden = false;
  $('toast').onclick = () => { $('toast').hidden = true; location.hash = 'g-' + g.id; };
}
$('check').onclick = () => { if (Date.now() - last < EVERY) { sync = 'Déjà vérifié il y a moins d\'une minute. Nouvel essai automatique'; drawList(); } refresh(); };

async function bootHosted() {
  document.body.classList.add('hosted');
  for (const [id, a] of await kv.all('an/')) saved.set(id, a);
  for (const [, m] of await kv.all('mois/')) m.pgns.forEach(put);
  for (const [id, g] of await kv.all('ordi/')) ordi.set(id, g);
  loadState = 'ok'; route(); refresh();
  const wake = () => { if (document.hidden) clearTimeout(timer); else refresh(); };
  document.addEventListener('visibilitychange', wake); addEventListener('pageshow', e => { if (e.persisted) wake(); }); // retour dans l'appli
}
async function boot() {
  (local.get('games') || []).forEach(put); if (games.size) route();
  addEventListener('hashchange', e => { prevHash = new URL(e.oldURL).hash; route(); });
  if (HOSTED) return bootHosted();
  const useCap = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
  useCap('sample').then(s => { sample = s; if (s && cur?.rv && !$('claude').textContent) $('ask').hidden = false; });
  db = await useCap('db');
  if (!db) { loadState = 'none'; return route(); }
  const t = setTimeout(() => { if (loadState === 'load') { loadState = 'err'; drawList(); } }, 15000);
  db.collection('analyses').onSnapshot(s => { for (const d of s.docs) { try { saved.set(d.id, JSON.parse(d.data().json)); } catch { /* analyse illisible : elle sera refaite */ } } }, () => {});
  db.collection('packs').onSnapshot(s => {
    clearTimeout(t); loadState = 'ok'; for (const d of s.docs) (d.data().pgns || []).forEach(put);
    if (cur) return; route();
  }, () => { clearTimeout(t); loadState = 'err'; drawList(); });
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ paste: $('paste').value }));
if (hot?.ready) hot.ready(d => { if (d?.paste) $('paste').value = d.paste; });
boot();
