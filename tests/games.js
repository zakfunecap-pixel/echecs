// Parties inventées pour les tests. Aucune partie réelle ne doit entrer dans ce dépôt public.
import { Chess } from '../vendor/chess.js';
import { OWNER as USERNAME } from '../src/config.js';

/** Ouvre au hasard, mais toujours de la même façon pour un même `seed`. */
function randomMoves(start, count, seed) {
  const chess = new Chess();
  start.split(' ').forEach((san) => chess.move(san));
  let state = seed + 1;
  for (let i = 0; i < count && !chess.isGameOver(); i++) {
    state = (state * 48271) % 2147483647;
    const moves = chess.moves().filter((san) => !san.endsWith('#'));
    if (!moves.length) break;
    chess.move(moves[state % moves.length]);
  }
  return chess;
}

/**
 * @param {object} options
 * @param {string} options.id identifiant, visible dans l'adresse
 * @param {string} options.opponent
 * @param {'w'|'b'} options.side camp de l'utilisateur
 * @param {'win'|'loss'|'draw'} options.outcome
 * @param {string} options.moves coups en notation anglaise
 * @param {number} options.random demi-coups ajoutés au hasard
 * @param {string} options.date « AAAA.MM.JJ »
 */
export function makeGame({
  id,
  opponent = 'Alice',
  side = 'w',
  outcome = 'loss',
  moves = 'e4 e5',
  random = 0,
  date = '2026.12.10',
  time = '10:00:00',
  control = '300',
  username = USERNAME,
}) {
  const chess = randomMoves(moves, random, id.length + id.charCodeAt(id.length - 1) * 97);
  const isWhite = side === 'w';
  const result = outcome === 'draw' ? '1/2-1/2' : (outcome === 'win') === isWhite ? '1-0' : '0-1';
  const headers = {
    Event: 'Live Chess',
    White: isWhite ? username : opponent,
    Black: isWhite ? opponent : username,
    Result: result,
    UTCDate: date,
    UTCTime: time,
    WhiteElo: '850',
    BlackElo: '850',
    TimeControl: control,
    EndDate: date,
    EndTime: time,
    Termination: outcome === 'loss' ? `${opponent} won by resignation` : `${username} won by resignation`,
    Link: `https://www.chess.com/game/live/${id}`,
  };
  const text = Object.entries(headers).map(([name, value]) => `[${name} "${value}"]`);
  const body = chess.pgn().split('\n\n').pop().replace(/ \*$/, '');
  return { rules: 'chess', pgn: `${text.join('\n')}\n\n${body} ${result}\n` };
}

/** La dame est donnée au troisième coup : 3. Dxf7+ Rxf7. */
export const QUEEN_BLUNDER = 'e4 e5 Qh5 Nc6 Qxf7+ Kxf7 Nf3 d6 Be2 Bg4';

/** Un historique varié : 40 parties de blitz, cinq adversaires, deux mois. */
export function makeHistory() {
  const openings = [
    ['w', 'd4 e6 e3 d5'],
    ['w', 'd4 d5 c4 e6 Nc3 Nf6'],
    ['b', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 e6'],
    ['b', 'b3 c5 Bb2 Nc6'],
  ];
  const names = ['Alice', 'Alice', 'Alice', 'Bruno', 'Bruno', 'Chloe', 'David'];
  return Array.from({ length: 40 }, (_, i) => {
    const [side, moves] = openings[i % openings.length];
    return makeGame({
      id: `partie${i}`,
      opponent: names[i % names.length],
      side,
      moves,
      random: 14,
      // La première ouverture perd toujours : elle doit ressortir comme point faible.
      outcome: i % 4 === 0 ? 'loss' : ['win', 'draw', 'loss'][i % 3],
      date: i < 10 ? '2026.11.20' : `2026.12.${String((i % 20) + 1).padStart(2, '0')}`,
      time: `10:${String(i).padStart(2, '0')}:00`,
    });
  });
}
