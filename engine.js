// Stockfish dans un Web Worker : une position à la fois.
let w, ready, waiting = null;
function boot() {
  return ready ||= new Promise((ok, ko) => {
    const wasm = new URL('engine/stockfish.wasm', document.baseURI).href;
    w = new Worker(new URL('engine/stockfish.js', document.baseURI).href + '#' + encodeURIComponent(wasm));
    const t = setTimeout(() => fail(new Error('Le moteur met trop de temps à démarrer.')), 60000);
    const fail = e => { clearTimeout(t); w.terminate(); ready = null; ko(e); waiting?.ko(e); waiting = null; };
    w.onerror = e => fail(new Error(e.message || 'Le moteur ne démarre pas.'));
    w.onmessage = ({ data }) => {
      if (typeof data !== 'string') return;
      if (data === 'uciok') w.postMessage('isready');
      else if (data === 'readyok') { clearTimeout(t); ok(); }
      else if (waiting) {
        if (data.startsWith('info') && data.includes(' pv ') && !/bound/.test(data)) { waiting.last = data; const k = data.match(/ multipv (\d+)/); if (k) waiting.lines[k[1] - 1] = data; }
        if (data.startsWith('bestmove')) { const x = waiting; waiting = null; x.ok([x.last, data.split(' ')[1], x.lines]); }
      }
    };
    w.postMessage('uci');
  });
}
async function ask(fen, multi, go) {
  await boot();
  return new Promise((ok, ko) => { waiting = { ok, ko, last: '', lines: [] }; w.postMessage('setoption name MultiPV value ' + multi); w.postMessage('position fen ' + fen); w.postMessage('go ' + go); });
}
async function evalFen(fen) {
  const [info, best] = await ask(fen, 1, 'depth 16 movetime 450');
  const s = fen.split(' ')[1] === 'w' ? 1 : -1, m = info.match(/score (cp|mate) (-?\d+)/) || [0, 'cp', 0];
  return { [m[1]]: m[2] * s, best, pv: (info.split(' pv ')[1] || best).trim().split(' ').slice(0, 10) };
}
let queue = Promise.resolve();
// Meilleurs coups d'une position, du point de vue du camp au trait : [{ move, cp | mate }]
export function search(fen, { depth, movetime, multi }) {
  const p = queue.then(async () => {
    const [, best, lines] = await ask(fen, multi, `depth ${depth} movetime ${movetime}`);
    const l = lines.filter(Boolean).map(x => { const m = x.match(/score (cp|mate) (-?\d+)/); return { move: x.split(' pv ')[1].split(' ')[0], [m[1]]: +m[2] }; });
    return l.length ? l : [{ move: best, cp: 0 }];
  });
  queue = p.catch(() => {}); return p;
}
// Rend les évaluations (point de vue des blancs) de toutes les positions, ou null si l'analyse est interrompue.
export function analyse(fens, end, onStep, stopped) {
  const run = async () => {
    const out = [];
    for (let i = 0; i < fens.length; i++) {
      if (stopped()) return null;
      out.push(i === fens.length - 1 && end ? { ...end, over: true, best: '', pv: [] } : await evalFen(fens[i]));
      onStep(i + 1, fens.length, out);
    }
    return out;
  };
  const p = queue.then(run); queue = p.catch(() => {}); return p;
}
