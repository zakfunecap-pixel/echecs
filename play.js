// Jouer contre Stockfish : niveaux adoucis, départ libre, depuis une ouverture ou depuis une position.
import { Chess } from './chess.js';
import { fr } from './analysis.js';
import { search } from './engine.js';
import { kv } from './history.js';

// d : profondeur ; t : tolérance (centipions) dans le choix du coup, 0 = toujours le meilleur.
export const LEVELS = [['Débutant', 3, 220], ['Facile', 5, 110], ['Moyen', 7, 45], ['Fort', 10, 12], ['Maximum', 16, 0]];
const START = new Chess().fen();
const NAME = { q: 'Dame', r: 'Tour', b: 'Fou', n: 'Cavalier' };

// Choix du coup : plus un coup est mauvais, moins il a de chances d'être joué.
export function pick(lines, t, rnd = Math.random()) {
  const v = l => l.mate != null ? (l.mate > 0 ? 5000 : -5000) : l.cp, top = v(lines[0]);
  if (!t) return lines[0].move;
  const w = lines.map(l => Math.exp((v(l) - top) / t)), sum = w.reduce((a, b) => a + b, 0);
  let x = rnd * sum; for (let i = 0; i < lines.length; i++) { x -= w[i]; if (x <= 0) return lines[i].move; }
  return lines[0].move;
}

export function setupPlay({ $, esc, board, me, onEnd, stopBackground }) {
  let G = null, busy = 0, sel = null, promo = null, note = '', arrow = null;
  const mine = () => G && !G.over && G.c.turn() === G.side;
  const save = () => kv.set('jeu', G && !G.over ? { fen: G.fen, side: G.side, level: G.level, book: G.book, name: G.name, ucis: G.c.history({ verbose: true }).map(m => m.lan) } : null);
  const make = o => { const c = new Chess(o.fen || START); for (const u of o.ucis || []) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return { fen: o.fen || START, side: o.side, level: o.level, book: o.book || null, name: o.name || '', c, over: null }; };

  let lvl = 1;
  function begin(o) {
    stopBackground(); busy++; sel = promo = arrow = null; note = '';
    const level = lvl = o.level ?? lvl;
    G = make({ ...o, level }); kv.set('niveau', level); save(); show(); turn();
  }
  async function resume() {
    if (G) return show();
    const s = await kv.get('jeu'); if (s && !G) { try { G = make(s); } catch { G = null; } }
    show(); if (G) { stopBackground(); turn(); }
  }
  // Coup attendu par l'ouverture suivie, tant que la partie ne s'en est pas écartée.
  const expected = (h = G.c.history()) => G.book && h.length < G.book.length && h.every((m, i) => m === G.book[i]) ? G.book[h.length] : null;

  async function turn() {
    if (finish() || mine()) return;
    const my = ++busy, c = G.c, [, d, t] = LEVELS[G.level], b = expected(); draw();
    try {
      const wait = new Promise(r => setTimeout(r, 450));
      const mv = b || pick(await search(c.fen(), { depth: d, movetime: 1200, multi: t ? 12 : 1 }), t);
      await wait; if (my !== busy) return;
      c.move(b ? b : { from: mv.slice(0, 2), to: mv.slice(2, 4), promotion: mv[4] });
      save(); if (!finish()) draw();
    } catch (e) { if (my === busy) { note = `L'ordinateur ne répond pas (${e.message}).`; draw(); } }
  }
  function finish() {
    const c = G.c; if (G.over) return true;
    if (c.isCheckmate()) end(c.turn() === G.side ? 'loss' : 'win', 'mat');
    else if (c.isGameOver()) end('draw', c.isStalemate() ? 'pat' : c.isThreefoldRepetition() ? 'répétition' : c.isInsufficientMaterial() ? 'matériel insuffisant' : 'règle des 50 coups');
    return !!G.over;
  }
  function end(outcome, reason) {
    busy++; const c = G.c, w = G.side === 'w', pc = `Ordinateur (${LEVELS[G.level][0].toLowerCase()})`;
    G.over = { outcome, reason };
    if (c.history().length > 1) {
      c.setHeader('White', w ? me : pc); c.setHeader('Black', w ? pc : me);
      c.setHeader('Result', outcome === 'draw' ? '1/2-1/2' : (outcome === 'win') === w ? '1-0' : '0-1');
      const id = 'ordi-' + Date.now();
      G.game = { id, pgn: c.pgn(), url: '', end: Date.now(), side: G.side, outcome, reason, opening: G.name || 'Partie libre', tc: 'Entraînement', inc: 0, white: w ? me : pc, black: w ? pc : me, wr: '', br: '', opp: pc, oppElo: '', me };
      onEnd(G.game);
    }
    save(); draw();
  }
  function play(from, to, promotion) {
    const c = G.c, want = expected(), m = c.move({ from, to, promotion }); sel = promo = arrow = null; note = '';
    if (want && m.san !== want) note = `Dans l'ouverture conseillée, le coup est ${fr(want)}. Tu peux annuler, ou continuer librement.`;
    else if (want && !expected()) note = 'Ouverture terminée. À toi de jouer la suite !';
    save(); draw(); turn();
  }
  const tap = sq => {
    if (!mine() || promo) return;
    const ms = sel ? G.c.moves({ square: sel, verbose: true }).filter(m => m.to === sq) : [];
    if (ms.length) { if (ms[0].promotion) { promo = ms[0]; draw(); } else play(sel, sq); return; }
    sel = G.c.get(sq)?.color === G.side && sel !== sq ? sq : null; draw();
  };
  async function hint() {
    const my = busy; $('pHint').disabled = true; const b = expected(); let u;
    try { u = b ? new Chess(G.c.fen()).move(b).lan : (await search(G.c.fen(), { depth: 14, movetime: 900, multi: 1 }))[0].move; } catch { return; }
    if (my !== busy || !mine()) return;
    arrow = { from: u.slice(0, 2), to: u.slice(2, 4) }; draw();
  }
  function undo() {
    busy++; const c = G.c; sel = promo = arrow = null; note = ''; G.over = null;
    if (c.turn() === G.side) c.undo(); c.undo();
    save(); draw(); turn();
  }

  function draw() {
    if (!G || $('play').hidden) return;
    const c = G.c, h = c.history({ verbose: true }), last = h.at(-1), el = $('pBoard');
    board(c.fen(), last && [last.from, last.to], false, arrow, el, G.side === 'b');
    const at = s => el.querySelector(`[data-s="${s}"]`);
    if (sel) { at(sel).classList.add('sel'); for (const m of c.moves({ square: sel, verbose: true })) at(m.to).classList.add(m.captured ? 'cap' : 'dot'); }
    if (c.isCheck()) { const k = c.findPiece({ type: 'k', color: c.turn() })[0]; if (k) at(k).classList.add('chk'); }
    const o = G.over, my = mine();
    $('pState').textContent = o ? { win: 'Gagné', loss: 'Perdu', draw: 'Partie nulle' }[o.outcome] + ` : ${o.reason}.` : my ? (c.isCheck() ? 'Échec ! À toi de jouer.' : 'À toi de jouer.') : 'L\'ordinateur réfléchit…';
    $('pNote').textContent = note; $('pNote').hidden = !note;
    $('pMoves').textContent = h.map((m, i) => (m.color === 'w' ? m.before.split(' ')[5] + '. ' : i ? '' : m.before.split(' ')[5] + '… ') + fr(m.san)).join(' ');
    $('pInfo').textContent = `${LEVELS[G.level][0]}${G.name ? ', ' + G.name : ''}`;
    $('pPromo').hidden = !promo;
    $('pUndo').disabled = h.length < (G.side === h[0]?.color ? 1 : 2); $('pHint').disabled = !my; $('pResign').hidden = !!o; $('pReview').hidden = !o || !G.game;
  }
  function show() { $('setup').hidden = !!G; $('table').hidden = !G; draw(); }

  $('pBoard').onclick = e => { const s = e.target.closest('[data-s]'); if (s) tap(s.dataset.s); };
  $('pPromo').innerHTML = Object.entries(NAME).map(([k, n]) => `<button data-p="${k}">${n}</button>`).join('');
  $('pPromo').onclick = e => { const b = e.target.closest('button'); if (b) play(promo.from, promo.to, b.dataset.p); };
  $('pUndo').onclick = undo; $('pHint').onclick = hint; $('pResign').onclick = () => { if ($('pResign').dataset.sure) { delete $('pResign').dataset.sure; $('pResign').textContent = 'Abandonner'; end('loss', 'abandon'); } else { $('pResign').dataset.sure = 1; $('pResign').textContent = 'Confirmer l\'abandon'; setTimeout(() => { delete $('pResign').dataset.sure; $('pResign').textContent = 'Abandonner'; }, 4000); } };
  $('pNew').onclick = () => { busy++; G = null; save(); show(); };
  $('pReview').onclick = () => { location.hash = 'g-' + G.game.id; };
  const seg = (id, i) => { for (const b of $(id).children) b.setAttribute('aria-pressed', +b.dataset.i === i); };
  const val = id => +$(id).querySelector('[aria-pressed=true]').dataset.i;
  $('sLevel').innerHTML = LEVELS.map(([n], i) => `<button data-i="${i}" aria-pressed="${i === 1}">${esc(n)}</button>`).join('');
  kv.get('niveau').then(n => { if (n != null) seg('sLevel', lvl = n); });
  for (const id of ['sLevel', 'sSide']) $(id).onclick = e => { const b = e.target.closest('button'); if (b) seg(id, +b.dataset.i); };
  $('sGo').onclick = () => { const s = val('sSide'); begin({ side: s === 2 ? 'wb'[Math.floor(Math.random() * 2)] : 'wb'[s], level: val('sLevel') }); };
  return { begin, resume, leave: () => { sel = null; }, active: () => !!G && !G.over };
}
