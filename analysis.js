// Logique pure : lecture des PGN, chances de gain, classement et explication des coups.
import { Chess } from './chess.js';

const NAMES = { p: 'un pion', n: 'un cavalier', b: 'un fou', r: 'une tour', q: 'la dame' };
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const fr = san => (san || '').replace(/[KQRBN]/g, c => ({ K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' })[c]);
const esc1 = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const header = (pgn, k) => (pgn.match(new RegExp('^\\[' + esc1(k) + ' "(.*)"\\]', 'm')) || [])[1] || '';

function cadence(tc) {
  if (!tc) return '';
  if (tc.includes('/')) return 'Différé';
  const [b, i] = tc.split('+').map(Number), t = b + 40 * (i || 0);
  const label = b % 60 ? b + ' s' : b / 60 + (i ? '' : ' min');
  return (t < 180 ? 'Bullet ' : t < 600 ? 'Blitz ' : 'Rapide ') + label + (i ? '+' + i : '');
}

export function toGame(pgn, me) {
  const h = k => header(pgn, k), url = h('Link');
  const variant = h('Variant');
  if ((variant && !/^standard$/i.test(variant)) || h('SetUp') === '1') return null;
  const white = h('White'), black = h('Black');
  if (!white || !black) return null;
  const date = (h('EndDate') || h('UTCDate') || h('Date')), time = h('EndTime') || h('UTCTime') || '00:00:00';
  const end = Date.parse(date.replaceAll('.', '-') + 'T' + time.slice(0, 8) + 'Z') || 0;
  let hash = 0; for (const c of pgn) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  const id = (url.match(/([\w-]+)\/?$/) || [])[1] || 'p' + hash;
  const side = black.toLowerCase() === me.toLowerCase() ? 'b' : 'w', result = h('Result');
  const outcome = result === '1/2-1/2' ? 'draw' : result === '1-0' ? (side === 'w' ? 'win' : 'loss') : result === '0-1' ? (side === 'b' ? 'win' : 'loss') : 'draw';
  const term = h('Termination');
  const reason = /checkmate/i.test(term) ? 'mat' : /resign/i.test(term) ? 'abandon' : /on time/i.test(term) ? 'temps' : /abandon/i.test(term) ? 'départ' : '';
  const opening = decodeURIComponent((h('ECOUrl').split('/openings/')[1] || '')).replace(/-?\.\.\..*$|-\d+\..*$/, '').replaceAll('-', ' ') || h('ECO');
  return { id, pgn, url, end, side, outcome, reason, opening, tc: cadence(h('TimeControl')), inc: +(h('TimeControl').split('+')[1] || 0),
    white, black, wr: h('WhiteElo'), br: h('BlackElo'), opp: side === 'w' ? black : white, oppElo: side === 'w' ? h('BlackElo') : h('WhiteElo'), me: side === 'w' ? white : black };
}

// Accepte la réponse JSON de chess.com, ou un ou plusieurs PGN.
export function readPaste(text, me) {
  const out = [];
  let pgns;
  try {
    const j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    pgns = (j.games || [j]).filter(g => g.pgn && (!g.rules || g.rules === 'chess')).map(g => g.pgn);
  } catch { pgns = text.replace(/\r/g, '').split(/(?=^\[Event )/m).filter(s => /^\[White "/m.test(s)); }
  for (const p of pgns) { const g = toGame(p.trim(), me); if (g) { try { plies(g); out.push(g); } catch { /* PGN illisible */ } } }
  return out;
}

export function plies(game) {
  const c = new Chess(); c.loadPgn(game.pgn);
  const h = c.history({ verbose: true });
  const clk = [...game.pgn.matchAll(/%clk\s+(\d+):(\d+):([\d.]+)/g)].map(m => +m[1] * 3600 + +m[2] * 60 + +m[3]);
  return h.map((m, i) => ({ san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to, before: m.before, after: m.after, color: m.color,
    n: +m.before.split(' ')[5], clock: clk.length === h.length ? clk[i] : null,
    spent: clk.length === h.length && i > 1 ? Math.max(0, clk[i - 2] - clk[i] + game.inc) : null }));
}

export const win = e => e.mate != null ? (e.mate > 0 ? 100 : 0) : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * e.cp)) - 1); // point de vue des blancs
export const pov = (e, side) => side === 'w' ? win(e) : 100 - win(e);
export const score = (e, side = 'w') => {
  const s = side === 'w' ? 1 : -1;
  if (e.over) return e.mate != null ? 'mat' : '0,0';
  if (e.mate != null) return (e.mate * s > 0 ? '' : '−') + 'M' + Math.abs(e.mate);
  const v = e.cp * s / 100; return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1).replace('.', ',');
};

export function line(fen, pv, max = 8) {
  const c = new Chess(fen), out = [];
  for (const u of pv.slice(0, max)) { try { const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); out.push({ san: m.san, from: m.from, to: m.to, after: m.after, captured: m.captured, promotion: m.promotion }); } catch { break; } }
  return out;
}
const balance = (fen, side) => { let s = 0; for (const c of fen.split(' ')[0]) if (/[a-z]/i.test(c)) s += VAL[c.toLowerCase()] * ((c === c.toUpperCase()) === (side === 'w') ? 1 : -1); return s; };
const heavy = fen => { let s = 0; for (const c of fen.split(' ')[0]) if (/[nbrq]/i.test(c)) s += VAL[c.toLowerCase()]; return s; };
// Bilan matériel d'une variante, arrêtée sur une position calme.
function swing(fen, ln, side) {
  let k = Math.min(5, ln.length); while (k < ln.length && ln[k - 1]?.captured) k++;
  if (!k || (k === ln.length && ln[k - 1].captured && k > 1)) k = Math.max(0, k - 1);
  return k ? balance(ln[k - 1].after, side) - balance(fen, side) : 0;
}
const worth = n => n >= 8 ? 'la dame ou l\'équivalent' : n >= 5 ? 'l\'équivalent d\'une tour' : n >= 3 ? 'l\'équivalent d\'une pièce' : 'du matériel (' + n + ' pions)';

export function review(game, ps, evs) {
  const mv = ps.map((p, i) => {
    const a = evs[i], b = evs[i + 1], w0 = pov(a, p.color), w1 = pov(b, p.color), drop = Math.max(0, w0 - w1), best = a.best === p.uci;
    const kind = best || drop < 2 ? 'best' : drop < 5 ? 'ok' : drop < 10 ? 'inacc' : drop < 20 ? 'mistake' : 'blunder';
    const phase = p.n <= 10 ? 'ouverture' : heavy(p.before) <= 26 ? 'finale' : 'milieu de jeu';
    return { ...p, i, w0, w1, drop, kind, phase, mine: p.color === game.side, acc: Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669)) };
  });
  for (const m of mv) if (/inacc|mistake|blunder/.test(m.kind)) m.text = explain(m, evs);
  const mine = mv.filter(m => m.mine), errs = mine.filter(m => m.kind === 'mistake' || m.kind === 'blunder');
  const big = [...errs].sort((a, b) => b.drop - a.drop);
  const key = (game.outcome === 'loss' && errs.filter(m => m.w0 >= 45 && m.w1 < 40).pop()) || big[0] || null;
  const avg = side => { const l = mv.filter(m => m.color === side); return l.length ? Math.round(l.reduce((s, m) => s + m.acc, 0) / l.length) : 0; };
  return { mv, errs, key, acc: avg(game.side), oppAcc: avg(game.side === 'w' ? 'b' : 'w'), why: why(game, mv, errs, key, evs) };
}

function explain(m, evs) {
  const a = evs[m.i], b = evs[m.i + 1], s = m.color === 'w' ? 1 : -1, you = m.mine;
  const mateFor = e => e.mate != null && e.mate * s > 0, mateAgainst = e => e.mate != null && e.mate * s < 0;
  const bestLn = line(m.before, a.pv, 10), reply = line(m.after, b.pv, 10), best = fr(bestLn[0]?.san);
  const T = you ? 'Tu' : 'Ton adversaire', out = [];
  if (mateFor(a) && !mateFor(b)) out.push(`${T} avai${you ? 's' : 't'} un mat en ${Math.abs(a.mate)} avec ${best}.`);
  if (mateAgainst(b) && !mateAgainst(a)) out.push(`Ce coup permet un mat en ${Math.abs(b.mate)}, en commençant par ${fr(reply[0]?.san)}.`);
  else {
    const lost = -swing(m.after, reply, m.color), r = reply[0];
    const already = balance(m.after, m.color) - balance(m.before, m.color); // ce que le coup vient de prendre
    if (r && lost - already >= 2) out.push(r.captured && VAL[r.captured] >= 3 && lost >= VAL[r.captured] - 1
      ? `Ce coup laisse prendre ${NAMES[r.captured]} en ${r.to} par ${fr(r.san)}.`
      : `Après ${fr(r.san)}, ${you ? 'tu perds' : 'il ou elle perd'} ${worth(lost - already)}.`);
  }
  if (!mateFor(a)) {
    const gain = swing(m.before, bestLn, m.color);
    if (gain >= 2) out.push(`${best} gagnait ${worth(gain)}.`);
  }
  if (!out.length) out.push(r0(m, reply));
  if (best && !out.join().includes(best)) out.push(`Le meilleur coup était ${best}.`);
  return out.join(' ');
}
const r0 = (m, reply) => `Pas de perte immédiate, mais la position se dégrade : ${m.mine ? 'tes' : 'ses'} chances passent de ${Math.round(m.w0)} % à ${Math.round(m.w1)} %${reply[0] ? `, la meilleure réponse étant ${fr(reply[0].san)}` : ''}.`;
export const label = m => `${m.n}${m.color === 'w' ? '.' : '…'} ${fr(m.san)}`;
const dur = s => s >= 60 ? Math.floor(s / 60) + ' min' + (s % 60 >= 1 ? ' ' + Math.floor(s % 60) + ' s' : '') : Math.round(s) + ' s';

function why(game, mv, errs, key, evs) {
  const p = [], lastW = pov(evs[evs.length - 1], game.side), loss = game.outcome === 'loss';
  if (loss && game.reason === 'temps') p.push(lastW >= 40 ? `C'est la pendule qui t'a fait perdre : la position finale restait jouable (${Math.round(lastW)} % de chances).` : 'Tu as perdu au temps, mais ta position était déjà mauvaise.');
  else if (loss && game.reason === 'mat') p.push('Tu as été mis en échec et mat.');
  else if (loss && game.reason === 'abandon') p.push(lastW >= 35 ? `Tu as abandonné alors que la position restait défendable (${Math.round(lastW)} % de chances).` : 'Tu as abandonné dans une position perdante.');
  else if (loss && game.reason === 'départ') p.push('Tu as quitté la partie.');
  if (key) p.push(`${loss ? 'Le tournant' : 'Ta plus grosse erreur'} : ${label(key)}. Tes chances passent de ${Math.round(key.w0)} % à ${Math.round(key.w1)} %. ${key.text}`);
  else if (loss) p.push('Aucune grosse erreur isolée : ton adversaire a pris l\'avantage petit à petit.');
  else p.push('Tu n\'as fait aucune grosse erreur.');
  const top = mv.filter(m => m.mine && m.w0 >= 85).pop();
  if (loss && top && top !== key) p.push(`Tu avais pourtant une position gagnante, encore au coup ${top.n}.`);
  if (errs.length > 1) {
    const c = {}; errs.forEach(m => c[m.phase] = (c[m.phase] || 0) + 1);
    const [ph, n] = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    p.push(n === errs.length ? `Tes ${n} erreurs sont toutes dans la même phase : ${ph}.` : `Sur tes ${errs.length} erreurs, ${n} ${n > 1 ? 'sont' : 'est'} dans la phase : ${ph}.`);
  }
  const t = errs.filter(m => m.spent != null);
  if (t.length) {
    const s = t.reduce((x, m) => x + m.spent, 0) / t.length, left = t.reduce((x, m) => x + m.clock, 0) / t.length;
    if (left < 30) p.push(`Tu étais en manque de temps sur ces coups : il te restait ${dur(left)} en moyenne.`);
    else if (s < 6 && left > 60) p.push(`Tu as joué ces erreurs vite, en ${dur(s)} en moyenne, alors qu'il te restait ${dur(left)}.`);
  }
  return p;
}
