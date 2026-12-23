// « Échiquier libre » : jouer les deux camps avec l'avis du moteur, ou à deux sur le même téléphone.
import { playLine, START_FEN } from '../chess/analysis.js';
import { storage } from '../data/storage.js';
import { t } from '../i18n.js';
import { lineViewer } from './learn.js';
import { startTraining } from './play.js';

/** Adresse de l'échiquier libre à partir d'une position. */
export const freeHash = (fen) => `libre-${fen.replaceAll(' ', '_')}`;

/** Ce qui est gardé d'une fois à l'autre. `computer` : camp joué par l'ordinateur, '' si l'on joue les deux. */
const FRESH = { start: START_FEN, ucis: [], index: 0, isAlone: true, isFlipped: false, computer: '' };
let board = null;

const save = () => storage.set('libre', board);

/** @param {string} [key] position demandée par un autre écran, espaces remplacés par « _ » */
export async function drawFree(key) {
  board ||= { ...FRESH, ...(await storage.get('libre')) };
  const wanted = key && decodeURIComponent(key).replaceAll('_', ' ');
  if (wanted && wanted !== board.start) {
    board = { ...FRESH, start: wanted, isFlipped: wanted.split(' ')[1] === 'b' };
  }
  const { isAlone } = board;
  let moves;
  try {
    moves = playLine(board.start, board.ucis, board.ucis.length);
  } catch {
    return null; // position impossible dans l'adresse
  }
  const bottom = () => (board.isFlipped ? 'b' : 'w');
  const other = (camp) => (camp === 'w' ? 'b' : 'w');
  const mine = () => (board.computer ? other(board.computer) : bottom());
  const viewer = lineViewer({
    fen: board.start,
    side: mine(),
    isFlipped: () => board.isFlipped,
    setup: {
      isNeutral: true,
      autoReply: isAlone && Boolean(board.computer),
      isGraded: isAlone,
      moves,
      past: moves.length,
      index: board.index,
      bottom,
    },
    onDraw: (line) => {
      board.ucis = line.withoutPlans().map(({ uci }) => uci);
      board.index = line.index;
      if (isAlone) board.computer = line.autoReply ? other(line.side) : '';
      save();
    },
  });
  /** Change un réglage, puis redessine l'écran. */
  const change = (changes) => {
    Object.assign(board, changes);
    save();
    dispatchEvent(new Event('hashchange'));
  };
  const mode = (value, text) =>
    `<button data-act="${value ? 'alone' : 'pair'}" aria-pressed="${isAlone === value}">${text}</button>`;
  return {
    title: t`Échiquier libre`,
    html: `
      <div class="seg">${mode(true, t`Avec l’avis du moteur`)}${mode(false, t`À deux, sans aide`)}</div>
      <div style="margin-top:12px">${viewer.html}</div>
      <div class="two">
        <button data-act="flip">${t`Retourner l’échiquier`}</button>
        <button data-act="clear">${t`Position de départ`}</button>
        <button data-act="play" class="wide">${t`Continuer contre l’ordinateur`}</button>
      </div>`,
    draw: () => {
      viewer.draw();
      viewer.line.reply(); // si l'ordinateur devait encore jouer en quittant l'écran
    },
    actions: {
      ...viewer.actions,
      alone: () => isAlone || change({ isAlone: true }),
      pair: () => isAlone && change({ isAlone: false }),
      flip: () => {
        board.isFlipped = !board.isFlipped;
        viewer.draw();
      },
      clear: () => {
        board = { ...FRESH, isAlone, isFlipped: board.isFlipped, computer: board.computer };
        save();
        if (location.hash === '#libre') change({});
        else location.replace('#libre');
      },
      play: () => {
        const { fen, isOver } = viewer.line;
        if (!isOver) startTraining({ fen, side: mine(), name: t`Échiquier libre` });
      },
    },
  };
}
