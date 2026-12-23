// « Gagner mes parties gagnées » : les parties où l'avantage n'a pas suffi, à rejouer contre l'ordinateur.
import { runBackground, stopBackground } from '../background.js';
import { drawBoard } from '../board.js';
import { plies } from '../chess/analysis.js';
import { conversionOf, winningStart } from '../chess/conversion.js';
import { reviewOf } from '../data/progress.js';
import { $, esc, formatDate, icon, plural } from '../dom.js';
import { recentGames } from '../insights.js';
import { state } from '../state.js';
import { startTraining } from './play.js';
import { t } from '../i18n.js';

const PAGE = 12;
const LEVEL = 15; // moyen : l'adversaire se défend sans être injouable
let shown = PAGE;

const REASON = { mat: t`mat`, abandon: t`abandon`, temps: t`temps écoulé`, départ: t`départ` };
export const conversionId = (game) => `gagne/${game.id}`;
export const percentOf = ({ won, total }) => Math.round((100 * won) / total);

const leadText = (lead) =>
  lead >= 9 ? t`l'équivalent d'une dame` : lead >= 5 ? t`l'équivalent d'une tour` : t`une pièce`;

/**
 * Une pièce de plus ne suffit pas toujours : le moteur vérifie les parties affichées, et celles où
 * l'adversaire avait de vraies menaces disparaissent de la liste.
 */
async function checkRows(list) {
  stopBackground(); // sinon il faudrait attendre la fin d'une partie entière
  const rows = [...$('page').querySelectorAll('[data-act^=replay-]')];
  for (const [i, { game }] of list.entries()) {
    const start = await winningStart(game).catch(() => true);
    if (!rows[i].isConnected || state.view !== 'page') return;
    if (!start) rows[i].remove();
  }
  runBackground();
}

export async function drawWinning() {
  const result = await conversionOf(recentGames());
  const { total, won, missed } = result;
  if (!total) {
    return {
      title: t`Gagner mes parties gagnées`,
      isWaiting: true,
      html: `<p class="empty">${t`Je n’ai pas encore trouvé de partie où tu avais une pièce de plus.`}</p>`,
    };
  }
  const list = missed.slice(0, shown);
  const done = missed.filter(({ game }) => reviewOf(conversionId(game)).level).length;
  const rows = list.map(({ game, lead }, i) => {
    const ending = game.outcome === 'draw' ? t`nulle` : t`perdue (${REASON[game.reason] || t`fin inconnue`})`;
    const isDone = reviewOf(conversionId(game)).level > 0;
    return `
      <button class="row" data-act="replay-${i}">
        <span class="bd mini" data-board="${i}"></span>
        <span>
          <strong>${t`Tu avais ${leadText(lead)} de plus`}</strong>
          <small>${t`${isDone ? `<span class="good">${t`Gagnée depuis.`} </span>` : ''}Partie ${ending} contre ${esc(game.opp)}, le ${formatDate(game.end, 'long')}`}</small>
        </span>
        ${icon('next')}
      </button>`;
  });
  const html = `
    <div class="card">
      <h2>${t`${percentOf(result)} % de tes avantages gagnés`}</h2>
      <p>${t`Avec une pièce de plus, tu as gagné ${won} partie${plural(won)} sur ${total}. Chaque partie ci-dessous est un point que tu avais presque.`}</p>
      <div class="meter" style="margin-top:12px"><i style="width:${percentOf(result)}%"></i></div>
    </div>
    <h2>${t`Les trois règles`}</h2>
    <ol>
      <li>${t`Enlève d'abord ses menaces. Tu n'as plus besoin de prendre de risques.`}</li>
      <li>${t`Échange les pièces, surtout les dames. Garde tes pions.`}</li>
      <li>${t`Avant chaque coup, vérifie que tu ne rends rien.`}</li>
    </ol>
    <button class="wide" style="margin-top:12px" data-go="lecon-echanger-devant">${t`Voir la leçon`}</button>
    <h2>${t`${missed.length} partie${plural(missed.length)} à rejouer`}</h2>
    <p class="hint">${t`Touche une partie : tu reprends au moment où tu étais nettement devant, contre l'ordinateur.${done ? t` ${done} déjà gagnée${plural(done)}.` : ''}`}</p>
    <p id="wait" class="note" style="margin-top:12px" role="status" hidden></p>
    <div class="group" style="margin-top:12px">${rows.join('')}</div>
    ${missed.length > shown ? `<button class="wide" style="margin-top:12px" data-more>${t`Voir plus`}</button>` : ''}`;

  const replay = async (game) => {
    const say = (text) => {
      const wait = $('wait');
      if (!wait) return;
      wait.hidden = false;
      wait.textContent = text;
      wait.scrollIntoView({ block: 'center' });
    };
    const { hash } = location;
    say(t`Je cherche le meilleur moment pour reprendre…`);
    stopBackground();
    try {
      const start = await winningStart(game);
      if (location.hash !== hash) return;
      if (!start) {
        say(
          t`Dans cette partie, l'adversaire avait de vraies menaces : ton avantage ne suffisait pas. Choisis-en une autre.`,
        );
        return;
      }
      startTraining({
        fen: start.fen,
        side: game.side,
        level: LEVEL,
        name: t`Gagne cette position (contre ${game.opp})`,
        exercise: { id: conversionId(game), target: 'win' },
      });
    } catch (error) {
      say(t`Le moteur ne répond pas (${error.message}). Réessaie.`);
    }
  };
  return {
    html,
    title: t`Gagner mes parties gagnées`,
    draw: () => {
      for (const element of $('page').querySelectorAll('[data-board]')) {
        const { game, ply } = list[element.dataset.board];
        drawBoard({ element, fen: plies(game)[ply].before, flip: game.side === 'b' });
      }
      checkRows(list);
    },
    actions: Object.fromEntries(list.map(({ game }, i) => [`replay-${i}`, () => replay(game)])),
    more: () => (shown += PAGE),
  };
}
