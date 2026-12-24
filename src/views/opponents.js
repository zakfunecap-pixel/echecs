// Adversaires : la liste, du plus joué au moins joué, puis la fiche de chacun.
import { pendingFor, restartBackground } from '../background.js';
import { drawBoard } from '../board.js';
import { plies, review } from '../chess/analysis.js';
import { GROUP_NAME } from '../chess/mistakes.js';
import { OPENINGS } from '../chess/openings.js';
import { planAgainst, scout } from '../chess/scouting.js';
import { followedRivals, historyProgress, opponents } from '../data/history.js';
import { $, esc, gameRows, icon, plural, recordBar, recordOf, recordText } from '../dom.js';
import { isInPeriod, periodSelect } from '../period.js';
import { analyses, byDate, games, rivalGames, state } from '../state.js';
import { capital, moveLabel } from '../chess/words.js';
import { subnav } from './subnav.js';
import { t } from '../i18n.js';

const PAGE = 40;
const filters = { period: '', name: '' };
let shown = PAGE;

const count = (list) => t`${list.length} partie${plural(list.length)}`;

export async function drawOpponents() {
  const all = [...games.values()];
  const { done, total } = await historyProgress();
  const followed = new Set(followedRivals());
  const query = filters.name.trim().toLowerCase();
  const list = opponents(all.filter((game) => isInPeriod(game, filters.period))).filter(([name]) =>
    name.toLowerCase().includes(query),
  );
  const rows = list.slice(0, shown).map(([name, played]) => {
    const record = recordOf(played);
    const tag = followed.has(name) ? ` <span class="tag" style="margin:0">${t`Suivi`}</span>` : '';
    return `
      <button class="row plain" data-go="adversaire-${encodeURIComponent(name)}">
        <span>
          <strong class="clip">${esc(name)}${tag}</strong>
          <small>${recordText(record)}</small>
          ${recordBar(record)}
        </span>
        <span class="end"><span class="count">${played.length}</span><br>${t`partie${plural(played.length)}`}</span>
      </button>`;
  });
  const history =
    done < total
      ? `<p class="note">${t`Historique : ${done} mois sur ${total} chargés. Le reste arrive petit à petit quand l'appli est ouverte, pour respecter les limites de chess.com.`}</p>`
      : '';
  return {
    title: t`Mes adversaires`,
    html: `
      ${subnav('parties', 'adversaires')}
      <div class="filters">
        ${periodSelect(all, filters.period)}
        <input id="search" type="search" placeholder="${t`Chercher un pseudo`}" aria-label="${t`Chercher un pseudo`}" value="${esc(filters.name)}" autocomplete="off" autocapitalize="off">
      </div>
      ${history}
      <h2>${t`${list.length} adversaire${plural(list.length)}, les plus joués d'abord`}</h2>
      <div class="group">${rows.join('') || `<p class="empty">${t`Personne ici.`}</p>`}</div>
      ${list.length > shown ? `<button class="wide" style="margin-top:12px" data-more>${t`Voir plus`}</button>` : ''}`,
    more: () => (shown += PAGE),
    filter: ({ period, name }) => {
      Object.assign(filters, period == null ? {} : { period }, name == null ? {} : { name });
      shown = PAGE;
    },
  };
}

// ---------- Fiche ----------

const duelFilters = { opponent: '', period: '', shown: PAGE };

const bullets = (list) => `<ul>${list.map((text) => `<li>${esc(text)}</li>`).join('')}</ul>`;

const systemsTable = (title, systems) =>
  systems.length
    ? `
      <h3 style="margin:16px 0 8px">${title}</h3>
      <div class="group">${systems
        .slice(0, 4)
        .map(
          ({ system, count: played, score }) => `
            <div class="row plain">
              <strong>${esc(capital(system))}</strong>
              <span class="end">${t`${played} partie${plural(played)}`}<br>${t`${Math.round(100 * score)} % des points`}</span>
            </div>`,
        )
        .join('')}</div>`
    : '';

/** Ouvertures jouées contre cette personne, avec un lien vers la leçon. */
function openingRows(myOpenings) {
  const rows = myOpenings.slice(0, 4).map(
    ({ id, count: played, score }) => `
      <button class="row plain" data-go="ouverture-${id}">
        <span><strong>${esc(OPENINGS[id].name)}</strong>
          <small>${t`Toi : ${Math.round(100 * score)} % des points sur ${played} partie${plural(played)}`}</small></span>
        ${icon('next')}
      </button>`,
  );
  return rows.length
    ? `<h2>${t`Les ouvertures à préparer`}</h2><div class="group">${rows.join('')}</div>`
    : '';
}

const SLICE = 24; // ms de calcul d'affilée : au-delà, l'écran ne répondrait plus

/** Relit d'avance les parties analysées, en laissant l'écran respirer. Le résultat reste en mémoire. */
async function readAhead(list) {
  let since = performance.now();
  for (const game of list) {
    const analysis = analyses.get(game.id);
    if (analysis) review(game, plies(game), analysis.evs);
    if (performance.now() - since < SLICE) continue;
    await new Promise((resolve) => setTimeout(resolve));
    since = performance.now();
  }
}

/** @param {string} name pseudo de l'adversaire */
export async function drawOpponent(name) {
  if (duelFilters.opponent !== name) Object.assign(duelFilters, { opponent: name, period: '', shown: PAGE });
  const duels = [...games.values()].filter((game) => game.opp === name).sort(byDate);
  if (!duels.length) return null;
  if (state.rival !== name) {
    state.rival = name; // ses parties passent devant dans l'analyse en arrière-plan
    restartBackground();
  }
  const isFollowed = followedRivals().includes(name);
  const others = rivalGames.get(name) || [];
  await readAhead([...duels, ...others]);
  const portrait = scout(name, duels, others, analyses);
  const { attack, defend } = planAgainst(portrait);
  const pending = pendingFor(name).length;
  const list = duels.filter((game) => isInPeriod(game, duelFilters.period));
  const record = recordOf(list);
  const top = portrait.groups[0];
  const examples = portrait.mistakes.filter(({ game }) => games.has(game.id)).slice(0, 3);

  const basis = isFollowed
    ? t`D'après ${count(duels)} contre toi et ${count(others)} contre d'autres joueurs, mises à jour deux fois par jour.`
    : t`D'après ${count(duels)} contre toi. Les parties contre d'autres joueurs ne sont lues que pour tes adversaires les plus fréquents.`;
  const wait = pending
    ? `<p class="note" style="margin-top:12px">${t`${pending} partie${plural(pending)} encore à analyser. Reste sur cette page, le plan se précise tout seul.`}</p>`
    : '';
  const notEnough = `<p class="hint">${t`Pas encore assez de parties analysées pour donner un conseil fiable.`}</p>`;

  const html = `
    <div class="card">
      <h2>${t`${record.score} % des points pour toi`}</h2>
      <p>${t`${recordText(record)}, sur ${count(list)}.`}</p>
      ${recordBar(record)}
    </div>
    <button class="main big" style="margin-top:16px" data-go="seance-defense-${encodeURIComponent(name)}">${t`M'entraîner contre ses débuts`}</button>
    <h2>${t`Comment attaquer`}</h2>
    ${attack.length ? bullets(attack) : notEnough}
    <h2>${t`Comment te défendre`}</h2>
    ${defend.length ? bullets(defend) : notEnough}
    <p class="hint" style="margin-top:12px">${t`${basis} ${portrait.analysed} analysée${plural(portrait.analysed)} par le moteur.`}</p>
    ${wait}
    ${openingRows(portrait.myOpenings)}
    <h2>${t`Son jeu`}</h2>
    ${systemsTable(t`Avec les blancs`, portrait.asWhite)}
    ${systemsTable(t`Avec les noirs`, portrait.asBlack)}
    ${
      top
        ? `<h3 style="margin:20px 0 8px">${t`Ses grosses erreurs`}</h3>
          <div class="group">${portrait.groups
            .map(
              ({ group, count: number }) => `
                <div class="row plain"><strong>${esc(GROUP_NAME[group])}</strong><span class="end count">${number}</span></div>`,
            )
            .join('')}</div>`
        : ''
    }
    ${
      examples.length
        ? `<h3 style="margin:20px 0 8px">${t`Exemples contre toi`}</h3>
          <div class="group">${examples
            .map(
              ({ game, move, ply }, i) => `
                <button class="row" data-game="${esc(game.id)}" data-ply="${ply}">
                  <span class="bd mini" data-board="${i}"></span>
                  <span><strong>${esc(moveLabel(move))}</strong><small>${esc(move.text)}</small></span>
                  ${icon('next')}
                </button>`,
            )
            .join('')}</div>`
        : ''
    }
    <h2>${t`Vos parties`}</h2>
    <div class="filters">${periodSelect(duels, duelFilters.period)}</div>
    <div class="group">${gameRows(list.slice(0, duelFilters.shown)) || `<p class="empty">${t`Aucune partie ici.`}</p>`}</div>
    ${list.length > duelFilters.shown ? `<button class="wide" style="margin-top:12px" data-more>${t`Voir plus`}</button>` : ''}`;
  return {
    html,
    title: name,
    draw: () => {
      for (const element of $('page').querySelectorAll('[data-board]')) {
        const { game, move } = examples[element.dataset.board];
        drawBoard({ element, fen: move.before, arrows: [{ ...move, role: 'bad' }], flip: game.side === 'b' });
      }
    },
    more: () => (duelFilters.shown += PAGE),
    filter: ({ period }) => Object.assign(duelFilters, { period, shown: PAGE }),
  };
}
