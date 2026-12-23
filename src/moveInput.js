// Jouer un coup en touchant l'échiquier : on touche une pièce, puis sa case d'arrivée.
// Sert à la partie contre l'ordinateur et à l'essai de coups dans une analyse.
import { t } from './i18n.js';

const PROMOTIONS = { q: t`Dame`, r: t`Tour`, b: t`Fou`, n: t`Cavalier` };

/**
 * @param {HTMLElement} element conteneur de l'échiquier dessiné par drawBoard
 * @param {object} options
 * @param {() => import('../vendor/chess.js').Chess} options.position position affichée
 * @param {() => ('w'|'b'|null)} options.side camp qui peut jouer maintenant, ou null
 * @param {() => ('w'|'b'|null)} [options.own] camp de l'utilisateur, s'il peut toucher une de ses pièces avant son
 *   tour : elle reste choisie, et `onWait` est prévenu
 * @param {() => void} [options.onWait]
 * @param {(move: {from: string, to: string, promotion?: string}) => void} options.onMove
 * @param {() => void} options.redraw redessine l'échiquier, puis appelle decorate()
 */
export function createMoveInput(
  element,
  { position, side, own = () => null, onWait = () => {}, onMove, redraw },
) {
  let selected = null;
  let early = null; // camp de la pièce choisie avant son tour
  let promotion = null; // coup de promotion en attente du choix de la pièce

  const square = (name) => element.querySelector(`[data-s="${name}"]`);

  function reset() {
    selected = early = null;
    promotion = null;
  }

  function tap(name) {
    const color = side();
    const chess = position();
    if (own() && own() !== color && chess.get(name)?.color === own()) {
      [selected, early, promotion] = [name, own(), null];
      redraw();
      onWait();
      return;
    }
    if (!color) return;
    early = null;
    const moves = selected
      ? chess.moves({ square: selected, verbose: true }).filter((move) => move.to === name)
      : [];
    if (moves.length) {
      const { from, to } = moves[0];
      if (moves[0].promotion) {
        promotion = { from, to };
        redraw();
      } else {
        reset();
        onMove({ from, to });
      }
      return;
    }
    promotion = null;
    selected = chess.get(name)?.color === color && selected !== name ? name : null;
    redraw();
  }

  element.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-p]');
    if (choice) {
      const move = { ...promotion, promotion: choice.dataset.p };
      reset();
      onMove(move);
      return;
    }
    const target = event.target.closest('[data-s]');
    if (target) tap(target.dataset.s);
  });

  /** Ajoute à l'échiquier la sélection, les cases possibles, l'échec et le choix de promotion. */
  function decorate() {
    const chess = position();
    if (early && chess.get(selected)?.color !== early) [selected, early] = [null, null]; // prise entre-temps
    if (selected) {
      square(selected).classList.add('sel');
      for (const move of chess.moves({ square: selected, verbose: true })) {
        square(move.to).classList.add(move.captured ? 'cap' : 'dot');
      }
    }
    if (chess.isCheck()) {
      const [king] = chess.findPiece({ type: 'k', color: chess.turn() });
      if (king) square(king).classList.add('chk');
    }
    if (promotion) {
      const buttons = Object.entries(PROMOTIONS).map(
        ([piece, name]) => `<button data-p="${piece}">${name}</button>`,
      );
      element.insertAdjacentHTML(
        'beforeend',
        `<section class="promo" aria-label="${t`Choisir la promotion`}">${buttons.join('')}</section>`,
      );
    }
  }

  return { decorate, reset };
}
