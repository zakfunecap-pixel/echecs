// Jouer un coup sur l'échiquier : toucher une pièce puis sa case d'arrivée, ou faire glisser la pièce.
// Le même pour tous les échiquiers.
import { markOwnMove } from './board.js';
import { t } from './i18n.js';

const DRAG_START = 6; // px : en dessous, c'est un appui
const FINGER_ZOOM = 1.7; // sous le doigt, la pièce grossit et remonte pour rester visible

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

  let drag = null; // appui en cours sur une pièce : { name, x, y, ghost, over }, `ghost` une fois qu'elle glisse

  const square = (name) => element.querySelector(`[data-s="${name}"]`);

  function reset() {
    selected = early = null;
    promotion = null;
  }

  /** Case sous le doigt, ou undefined hors de l'échiquier. */
  function squareAt(x, y) {
    const { left, top, width, height } = element.getBoundingClientRect();
    const [column, row] = [Math.floor((8 * (x - left)) / width), Math.floor((8 * (y - top)) / height)];
    const isInside = column >= 0 && column < 8 && row >= 0 && row < 8;
    return isInside ? element.children[8 * row + column]?.dataset.s : undefined;
  }

  /** Le doigt a bougé : la pièce le suit, si elle peut jouer maintenant. */
  function pickUp(event) {
    const { name } = drag;
    const color = (side() || own()) && position().get(name)?.color;
    // L'ordinateur joue la suite : prendre une de ses pièces lui reprend la main, comme un appui.
    if (color && side() !== color && own() === color) square(name).click();
    if (!color || side() !== color) {
      drag = null;
      return;
    }
    const drawing = square(name).querySelector('svg');
    if (!drawing) {
      drag = null;
      return;
    }
    const size = square(name).offsetWidth * (event.pointerType === 'mouse' ? 1 : FINGER_ZOOM);
    const ghost = document.createElement('div');
    ghost.className = 'ghost';
    ghost.style.width = ghost.style.height = `${size}px`;
    ghost.append(drawing.cloneNode(true));
    document.body.append(ghost);
    Object.assign(drag, { ghost, size, lift: event.pointerType === 'mouse' ? 0 : size / 3 });
    // L'échiquier se redessine : c'est lui, et non la case, qui doit recevoir la suite du geste.
    element.setPointerCapture(event.pointerId);
    [selected, early, promotion] = [name, null, null];
    redraw();
  }

  function follow({ clientX, clientY }) {
    const { ghost, size, lift } = drag;
    ghost.style.transform = `translate(${clientX - size / 2}px, ${clientY - size / 2 - lift}px)`;
    drag.over = squareAt(clientX, clientY);
    element.querySelector('.over')?.classList.remove('over');
    if (drag.over) square(drag.over).classList.add('over');
  }

  /** Repose la pièce : le coup est joué s'il est permis, sinon elle reste choisie. */
  function putDown(isPlayed) {
    const { ghost, name, over } = drag;
    drag = null;
    if (!ghost) return;
    ghost.remove();
    const move =
      isPlayed &&
      side() &&
      position()
        .moves({ square: name, verbose: true })
        .find(({ to }) => to === over);
    if (move) markOwnMove(element, true);
    if (move && !move.promotion) {
      reset();
      onMove({ from: name, to: over });
      return;
    }
    if (move) promotion = { from: name, to: over };
    redraw();
  }

  element.addEventListener('pointerdown', (event) => {
    if (drag?.ghost || event.button || !event.isPrimary || promotion) return;
    const name = event.target.closest('[data-s]')?.dataset.s;
    drag = name ? { name, x: event.clientX, y: event.clientY, ghost: null } : null;
  });
  element.addEventListener('pointermove', (event) => {
    if (!drag || !event.isPrimary) return;
    if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > DRAG_START) pickUp(event);
    if (drag?.ghost) follow(event);
  });
  element.addEventListener('pointerup', (event) => drag && event.isPrimary && putDown(true));
  element.addEventListener('pointercancel', () => drag && putDown(false));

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
        markOwnMove(element);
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
      markOwnMove(element);
      onMove(move);
      return;
    }
    const target = event.target.closest('[data-s]');
    if (target) tap(target.dataset.s);
  });

  /** Ajoute à l'échiquier la sélection, les cases possibles, l'échec et le choix de promotion. */
  function decorate() {
    const chess = position();
    // Une pièce qui peut jouer se fait glisser ; ailleurs, le doigt fait défiler la page.
    const movable = [side(), own()];
    for (const { square: name, color } of chess.board().flat().filter(Boolean))
      if (movable.includes(color)) square(name).classList.add('grab');
    if (drag?.ghost) square(drag.name).classList.add('held');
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
