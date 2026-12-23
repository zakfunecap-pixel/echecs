// Barre des chances : la part blanche monte quand les Blancs vont mieux. La même au-dessus de chaque échiquier.
import { stopBackground } from './background.js';
import { whiteChances } from './chess/analysis.js';
import { analysisOf, knownAnalysis } from './chess/evaluations.js';
import { t } from './i18n.js';

const ROOM = 32; // part de la barre qu'il faut pour écrire « Blancs »
const DELAY = 120; // ms : quand les coups défilent vite, seule la dernière position est étudiée

const shown = new WeakMap(); // position affichée par chaque barre
let wanted = null; // prochaine position à étudier : { bar, fen }
let isRunning = false;

const HTML = `
  <b></b>
  <span class="track"><i>${t`Blancs`}</i><i>${t`Noirs`}</i></span>
  <b></b>`;

function paint(bar, evaluation) {
  if (!bar.childElementCount) bar.innerHTML = HTML;
  const [left, track, right] = bar.children;
  bar.classList.toggle('wait', !evaluation);
  if (!evaluation) {
    // Le moteur réfléchit : la barre garde sa place d'avant, sans chiffre périmé.
    left.textContent = right.textContent = '…';
    bar.setAttribute('aria-label', t`Chances de gagner : calcul en cours`);
    return;
  }
  const exact = whiteChances(evaluation);
  // 100 % est réservé au mat.
  const white = evaluation.mate != null ? exact : Math.min(99, Math.max(1, Math.round(exact)));
  left.textContent = `${white} %`;
  right.textContent = `${100 - white} %`;
  track.firstElementChild.style.width = `${white}%`;
  // Trop peu de place pour le mot : il serait coupé.
  track.firstElementChild.classList.toggle('mute', white < ROOM);
  track.lastElementChild.classList.toggle('mute', 100 - white < ROOM);
  bar.setAttribute('aria-label', t`Chances de gagner : Blancs ${white} %, Noirs ${100 - white} %`);
}

async function run() {
  if (isRunning) return;
  isRunning = true;
  while (wanted) {
    await new Promise((resolve) => setTimeout(resolve, DELAY));
    const { bar, fen } = wanted;
    wanted = null;
    if (shown.get(bar) !== fen || !bar.offsetParent) continue;
    stopBackground(); // sinon il faudrait attendre la fin d'une partie entière
    const evaluation = await analysisOf(fen).catch(() => null);
    if (evaluation && shown.get(bar) === fen) paint(bar, evaluation);
  }
  isRunning = false;
}

/**
 * Affiche les chances dans une position. Sans avis connu, le moteur est interrogé.
 * @param {HTMLElement} bar élément de classe « chances »
 * @param {string} fen
 * @param {{evaluation?: import('./chess/analysis.js').Evaluation, canAsk?: boolean}} [options]
 *   evaluation : avis déjà calculé ; canAsk : false si l'écran s'occupe lui-même du moteur
 */
export function drawChances(bar, fen, { evaluation = knownAnalysis(fen), canAsk = true } = {}) {
  shown.set(bar, fen);
  paint(bar, evaluation);
  if (evaluation || !canAsk) return;
  wanted = { bar, fen };
  run();
}
