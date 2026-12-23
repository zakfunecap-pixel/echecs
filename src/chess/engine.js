// Stockfish dans un Web Worker. Le moteur ne traite qu'une demande à la fois : tout passe par `queue`.
import { ANALYSIS } from '../config.js';

const STARTUP_TIMEOUT = 60_000;

let worker = null;
let ready = null; // promesse résolue quand le moteur est prêt
let pending = null; // demande en cours : { resolve, reject, last, lines }
let queue = Promise.resolve();

function boot() {
  return (ready ||= new Promise((resolve, reject) => {
    // Le script du moteur lit l'adresse du fichier .wasm après le « # ».
    const url = (file) => new URL(`vendor/stockfish/${file}`, document.baseURI).href;
    worker = new Worker(`${url('stockfish.js')}#${encodeURIComponent(url('stockfish.wasm'))}`);

    const fail = (message) => {
      clearTimeout(timer);
      worker.terminate();
      ready = null; // permet un nouvel essai
      const error = new Error(message);
      reject(error);
      pending?.reject(error);
      pending = null;
    };
    const timer = setTimeout(() => fail('Le moteur met trop de temps à démarrer.'), STARTUP_TIMEOUT);

    worker.onerror = (event) => fail(event.message || 'Le moteur ne démarre pas.');
    worker.onmessage = ({ data }) => {
      if (typeof data !== 'string') return;
      if (data === 'uciok') worker.postMessage('isready');
      else if (data === 'readyok') {
        clearTimeout(timer);
        resolve();
      } else if (pending) onAnswer(data);
    };
    worker.postMessage('uci');
  }));
}

function onAnswer(text) {
  if (text.startsWith('info') && text.includes(' pv ') && !text.includes('bound')) {
    pending.last = text;
    const rank = text.match(/ multipv (\d+)/);
    if (rank) pending.lines[rank[1] - 1] = text;
  }
  if (text.startsWith('bestmove')) {
    const { resolve, last, lines } = pending;
    pending = null;
    resolve({ last, lines: lines.filter(Boolean), best: text.split(' ')[1] });
  }
}

async function ask(fen, { depth, movetime, lines = 1, isFresh }) {
  await boot();
  return new Promise((resolve, reject) => {
    pending = { resolve, reject, last: '', lines: [] };
    if (isFresh) worker.postMessage('setoption name Clear Hash');
    worker.postMessage(`setoption name MultiPV value ${lines}`);
    worker.postMessage(`position fen ${fen}`);
    worker.postMessage(`go depth ${depth} movetime ${movetime}`);
  });
}

function enqueue(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

const scoreOf = (info) => info.match(/score (cp|mate) (-?\d+)/) || [null, 'cp', 0];
const variationOf = (info) => info.split(' pv ')[1]?.trim().split(' ') || [];

async function evaluateNow(fen) {
  const { last, best } = await ask(fen, ANALYSIS);
  const [, unit, value] = scoreOf(last);
  const sign = fen.split(' ')[1] === 'w' ? 1 : -1; // Stockfish parle pour le camp au trait
  const pv = variationOf(last);
  return { [unit]: value * sign, best, pv: (pv.length ? pv : [best]).slice(0, 10) };
}

/** Évalue une seule position, du point de vue des blancs. */
export const evaluate = (fen) => enqueue(() => evaluateNow(fen));

/**
 * Évalue toutes les positions d'une partie, du point de vue des blancs.
 * @param {string[]} fens positions, départ compris
 * @param {object|null} end évaluation connue de la position finale (mat, pat), sinon null
 * @param {(done: number, total: number) => void} onStep appelé après chaque position
 * @param {() => boolean} stopped rend true pour interrompre
 * @returns {Promise<import('./analysis.js').Evaluation[]|null>} null si l'analyse est interrompue
 */
export function analyse(fens, end, onStep, stopped) {
  return enqueue(async () => {
    const evaluations = [];
    for (const [i, fen] of fens.entries()) {
      if (stopped()) return null;
      const isFinal = end && i === fens.length - 1;
      evaluations.push(isFinal ? { ...end, over: true, best: '', pv: [] } : await evaluateNow(fen));
      onStep(i + 1, fens.length);
    }
    return evaluations;
  });
}

/**
 * Meilleurs coups d'une position, du point de vue du camp au trait.
 * `isFresh` oublie les calculs précédents : l'ordinateur ne profite pas de ceux de la barre des chances.
 * @returns {Promise<{move: string, cp?: number, mate?: number}[]>}
 */
export function search(fen, { depth, movetime, lines, isFresh }) {
  return enqueue(async () => {
    const answer = await ask(fen, { depth, movetime, lines, isFresh });
    const moves = answer.lines.map((info) => {
      const [, unit, value] = scoreOf(info);
      return { move: variationOf(info)[0], [unit]: +value };
    });
    return moves.length ? moves : [{ move: answer.best, cp: 0 }];
  });
}
