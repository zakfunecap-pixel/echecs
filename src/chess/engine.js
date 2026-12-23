// Stockfish dans un Web Worker. Le moteur ne traite qu'une demande à la fois : tout passe par `queue`.
import { ANALYSIS, SKETCH } from '../config.js';
import { t } from '../i18n.js';

const STARTUP_TIMEOUT = 60_000;
const KEPT = 4000; // positions gardées en mémoire, une cinquantaine de parties

let worker = null;
let ready = null; // promesse résolue quand le moteur est prêt
let pending = null; // demande en cours : { resolve, reject, last, lines }
let queue = Promise.resolve();
const known = new Map(); // avis complets, par FEN : une analyse interrompue reprend où elle en était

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
    const timer = setTimeout(() => fail(t`Le moteur met trop de temps à démarrer.`), STARTUP_TIMEOUT);

    worker.onerror = (event) => fail(event.message || t`Le moteur ne démarre pas.`);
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

async function evaluateNow(fen, limits = ANALYSIS) {
  if (known.has(fen)) return known.get(fen);
  const { last, best } = await ask(fen, limits);
  const [, unit, value] = scoreOf(last);
  const sign = fen.split(' ')[1] === 'w' ? 1 : -1; // Stockfish parle pour le camp au trait
  const pv = variationOf(last);
  const evaluation = { [unit]: value * sign, best, pv: (pv.length ? pv : [best]).slice(0, 10) };
  if (limits === ANALYSIS) {
    if (known.size >= KEPT) known.delete(known.keys().next().value);
    known.set(fen, evaluation);
  }
  return evaluation;
}

/** Démarre le moteur d'avance : la première analyse n'aura pas à l'attendre. */
export const warmUp = () => enqueue(boot).catch(() => {});

/** Évalue une seule position, du point de vue des blancs. */
export const evaluate = (fen) => enqueue(() => evaluateNow(fen));

/**
 * Évalue toutes les positions d'une partie, du point de vue des blancs. Entre deux positions, le moteur peut
 * répondre à une autre demande : une analyse en cours ne fait pas attendre celui qui joue un coup.
 * @param {string[]} fens positions, départ compris
 * @param {object|null} end évaluation connue de la position finale (mat, pat), sinon null
 * @param {(done: number, total: number) => void} onStep appelé après chaque position
 * @param {() => boolean} stopped rend true pour interrompre
 * @param {boolean} [isSketch] premier avis, rapide : quelques secondes pour toute la partie
 * @returns {Promise<import('./analysis.js').Evaluation[]|null>} null si l'analyse est interrompue
 */
export async function analyse(fens, end, onStep, stopped, isSketch = false) {
  const evaluations = [];
  for (const [i, fen] of fens.entries()) {
    if (stopped()) return null;
    const isFinal = end && i === fens.length - 1;
    evaluations.push(
      isFinal
        ? { ...end, over: true, best: '', pv: [] }
        : await enqueue(() => evaluateNow(fen, isSketch ? SKETCH : ANALYSIS)),
    );
    onStep(i + 1, fens.length);
  }
  return evaluations;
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
