// Stockfish en ligne de commande, pour les outils de ce dossier.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ENGINE = fileURLToPath(new URL('../vendor/stockfish/stockfish.js', import.meta.url));

export function startEngine() {
  const engine = spawn(process.execPath, [ENGINE]);
  engine.on('exit', (code) => code && console.error(`Stockfish s'est arrêté (${code}).`));
  let buffer = '';
  let onLine = () => {};
  engine.stdout.on('data', (data) => {
    buffer += data;
    const lines = buffer.split('\n');
    buffer = lines.pop();
    lines.forEach((line) => onLine(line));
  });

  /**
   * Meilleurs coups d'une position, du point de vue du camp au trait.
   * @returns {Promise<{pv: string[], cp?: number, mate?: number, value: number}[]>} value : mat = ±10000
   */
  const search = (fen, { depth = 12, movetime = 1000, lines = 1 } = {}) =>
    new Promise((resolve) => {
      const found = [];
      onLine = (line) => {
        const info = line.match(/multipv (\d+) score (cp|mate) (-?\d+)(?! \w*bound).* pv (.+)/);
        if (info) {
          const [, rank, unit, score, pv] = info;
          const value = unit === 'cp' ? +score : Math.sign(score) * (10_000 - Math.abs(score));
          found[rank - 1] = { pv: pv.trim().split(' '), [unit]: +score, value };
        }
        if (line.startsWith('bestmove')) resolve(found.filter(Boolean));
      };
      engine.stdin.write(`setoption name MultiPV value ${lines}\n`);
      engine.stdin.write(`position fen ${fen}\ngo depth ${depth} movetime ${movetime}\n`);
    });

  return { search, stop: () => engine.kill() };
}
