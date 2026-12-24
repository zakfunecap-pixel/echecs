// Accueil, court : où en est l'utilisateur, son programme du jour, sa dernière partie, sa faille n° 1.
import { paceText } from '../chess/pace.js';
import { drawBoard } from '../board.js';
import { plies, review } from '../chess/analysis.js';
import { conversionSoon } from '../chess/conversion.js';
import { GROUP_HELP } from '../chess/mistakes.js';
import { currentStreak, DAILY_GOAL, doneToday, experience } from '../data/activity.js';
import { player } from '../data/player.js';
import { skillLevel, SKILL_NAME, starsHtml } from '../data/skills.js';
import { isSyncing } from '../data/sync.js';
import { offline } from '../data/offline.js';
import { $, esc, formatDate, formatTime, icon, plural, resultTag } from '../dom.js';
import { insightsSoon, recentGames } from '../insights.js';
import { analyses, games, newestGame, state } from '../state.js';
import { rankedGroups, TREND_GAMES, trendOf } from './errors.js';
import { link, weekDots } from './progress.js';
import { levelRing } from './trophies.js';
import { t } from '../i18n.js';

const SKILL_ICON = { pieces: 'shield', tactique: 'bolt', mat: 'flag', occasion: 'trophy', menaces: 'eye' };
const PROBLEMS_GOAL = 5;

/** Niveau, série de jours, et la semaine. Un appui ouvre les trophées. */
function welcomeCard() {
  const { level, left, grade } = experience();
  const streak = currentStreak();
  return `
    <button class="card welcome" data-go="trophees">
      <span class="levelcard">
        ${levelRing()}
        <span>
          <strong class="clip">${t`Salut ${esc(player())} !`}</strong>
          <span>${t`Niveau ${level}`} · ${grade.name}</span>
          <small>${streak ? t`${streak} jour${plural(streak)} d'affilée` : t`Fais un exercice aujourd’hui pour commencer une série.`}</small>
        </span>
        ${icon('next')}
      </span>
      ${weekDots()}
      <small class="hint">${t`Encore ${left} points avant le niveau ${level + 1}.`}</small>
    </button>`;
}

/** Trois choses à faire dans la journée, dans l'ordre. */
function missions() {
  const drills = doneToday('exercice');
  const problems = doneToday('probleme');
  const plays = doneToday('jeu') + doneToday('partie');
  return [
    {
      go: 'seance-jour',
      icon: 'target',
      name: t`Ta séance du jour`,
      text: t`Tes propres fautes et tes ouvertures`,
      done: drills,
      goal: DAILY_GOAL,
    },
    {
      go: 'problemes-suite',
      icon: 'puzzle',
      name: t`${PROBLEMS_GOAL} problèmes`,
      text: t`Trouve le coup gagnant`,
      done: problems,
      goal: PROBLEMS_GOAL,
    },
    {
      go: 'jeux',
      icon: 'gamepad',
      name: t`Un jeu ou une partie`,
      text: t`Pour finir en s’amusant`,
      done: plays,
      goal: 1,
    },
  ];
}

function programCard() {
  const list = missions();
  const next = list.find(({ done, goal }) => done < goal);
  const hasStarted = list.some(({ done }) => done);
  const rows = list.map(({ go, icon: symbol, name, text, done, goal }) => {
    const isDone = done >= goal;
    return `
      <button class="row${isDone ? ' done' : ''}${next?.go === go ? ' now' : ''}" data-go="${go}">
        <span class="badge">${icon(isDone ? 'check' : symbol)}</span>
        <span><strong>${name}</strong><small>${text}</small></span>
        <span class="count">${isDone ? t`Fait` : `${done} / ${goal}`}</span>
      </button>`;
  });
  return `
    <h2>${t`Ton programme du jour`}</h2>
    <div class="group program">
      ${rows.join('')}
      <div class="go"><button class="main big" data-go="${next ? next.go : 'jeux'}">${
        next ? (hasStarted ? t`Continuer` : t`C’est parti`) : t`Programme fini : un jeu pour le plaisir`
      }</button></div>
    </div>`;
}

/** Moment à montrer sur l'échiquier : le tournant si la partie est analysée, sinon la fin. */
function latestCard(game) {
  const moves = plies(game);
  const analysis = analyses.get(game.id);
  const report = analysis && review(game, moves, analysis.evs);
  const move = report?.key ? moves[report.key.i] : moves.at(-1);
  const { progress } = state;
  const text = report
    ? report.why.slice(0, 2).join(' ')
    : progress?.id === game.id
      ? t`Analyse en cours : ${Math.round((100 * progress.done) / progress.total)} %`
      : t`Touche pour lancer l'analyse.`;
  const isToday = new Date(game.end).toDateString() === new Date().toDateString();
  const day = isToday ? t`Aujourd'hui` : t`Le ${formatDate(game.end, 'long')}`;
  const html = `
    <button id="lastGame" class="card" data-game="${esc(game.id)}" ${report?.key ? `data-ply="${report.key.i + 1}"` : ''}>
      <span class="bd mini" data-latest></span>
      <span>
        <small>${t`${day} à ${formatTime(game.end)}`}</small>
        <strong>${resultTag(game.outcome)} <span class="clip">${esc(game.opp)}</span></strong>
        <span class="text">${esc(text)}</span>
      </span>
    </button>
    ${
      report?.errors.length
        ? `<button class="wide" style="margin-top:8px" data-go="seance-partie-${esc(game.id)}">${report.errors.length > 1 ? t`Corriger mes ${report.errors.length} erreurs` : t`Corriger mon erreur`}</button>`
        : ''
    }`;
  const draw = () => {
    const element = $('page').querySelector('[data-latest]');
    if (move) {
      const flip = game.side === 'b';
      if (report?.key) drawBoard({ element, fen: move.before, arrows: [{ ...move, role: 'bad' }], flip });
      else drawBoard({ element, fen: move.after, last: move, flip });
    }
  };
  return { html, draw };
}

const tile = (go, symbol, title, text) => `
  <button class="tile" data-go="${go}">
    <span class="badge">${icon(symbol)}</span>
    <strong>${title}</strong>
    <small>${esc(text)}</small>
  </button>`;

/** Entraînements, communs à l'accueil et à « Apprendre ». */
export function trainingTiles() {
  const conversion = conversionSoon(recentGames());
  const missed = conversion?.missed.length;
  return `
    <div class="tiles lead">
      ${tile('problemes', 'puzzle', t`Problèmes`, t`Trouve le coup gagnant et fais monter ton score`)}
      ${tile('seance-menaces', 'eye', t`Menaces cachées`, t`Vois le coup venir avant qu’il tombe`)}
      ${tile('seance-gaffe', 'shield', t`Coup sûr ou gaffe`, t`Repérer le danger avant de jouer`)}
      ${tile('eclair', 'bolt', t`Série éclair`, t`Trois minutes de tactique`)}
      ${tile('gagner', 'trophy', t`Gagner mes parties gagnées`, missed ? t`${missed} parties à rejouer` : t`Finir quand tu es devant`)}
      ${tile('libre', 'pawn', t`Échiquier libre`, t`Joue les deux camps, avec l’avis du moteur`)}
      ${tile('jeux', 'gamepad', t`Mini-jeux`, t`Une à trois minutes chacun`)}
    </div>`;
}

/** Ce qui manque pour la prochaine étoile. */
const nextStar = ({ left }) =>
  left
    ? t`Encore ${left} exercice${plural(left)} réussi${plural(left)} avant la prochaine étoile.`
    : t`Trois étoiles : garde le rythme.`;

/** La faille recule-t-elle dans les vraies parties ? */
function trendNote(trend) {
  if (!trend) return '';
  const { now, before, change } = trend;
  if (!change) return `<p>${t`Stable sur tes ${2 * TREND_GAMES} dernières parties.`}</p>`;
  return change < 0
    ? `<p class="good"><strong>${t`Tu progresses : ${now} dans tes ${TREND_GAMES} dernières parties, contre ${before} dans les ${TREND_GAMES} d'avant.`}</strong></p>`
    : `<p>${t`Attention, ça remonte : ${now} dans tes ${TREND_GAMES} dernières parties, contre ${before} dans les ${TREND_GAMES} d'avant.`}</p>`;
}

/** Sur l'accueil : la faille n° 1 seulement. */
function flawCard(stats) {
  if (!stats?.advice) return '';
  const { advice, counts, analysed } = stats;
  const { stars, share } = skillLevel(advice);
  return `
    <h2>${t`Ta faille n° 1`}</h2>
    <div class="card">
      <h3>${esc(SKILL_NAME[advice])} ${starsHtml(stars)}</h3>
      <p>${t`${counts[advice]} fois dans tes ${analysed} dernières parties ${paceText()}`}.</p>
      ${trendNote(trendOf(advice, stats))}
      <span class="meter" style="display:block;margin:12px 0 0"><i style="width:${100 * share}%"></i></span>
      <div class="two">
        <button data-go="progres">${t`Toutes mes failles`}</button>
        <button class="main" data-go="seance-erreurs-${advice}">${t`M'entraîner`}</button>
      </div>
    </div>`;
}

/** Dans « Progrès » : toutes les failles, la plus coûteuse en premier. Chacune s'entraîne d'un appui. */
export function flawsCard(stats) {
  if (!stats?.advice) return '';
  const { advice, counts, analysed } = stats;
  const others = rankedGroups(counts).filter((group) => SKILL_NAME[group] && group !== advice);
  const best = skillLevel(advice);
  const rows = [...others, 'menaces'].map((skill) => {
    const level = skillLevel(skill);
    const count = counts[skill];
    return `
      <button class="row" data-go="${skill === 'menaces' ? 'seance-menaces' : `seance-erreurs-${skill}`}">
        <span class="badge">${icon(SKILL_ICON[skill])}</span>
        <span>
          <strong>${esc(SKILL_NAME[skill])}</strong>
          <small>${skill === 'menaces' ? t`Vois le coup venir avant qu’il tombe` : t`${count} fois dans tes parties`}</small>
        </span>
        ${starsHtml(level.stars)}
      </button>`;
  });
  return `
    <h2>${t`Tes failles`}</h2>
    <div class="card">
      <span class="tag">${t`La n° 1`}</span>
      <h3>${esc(SKILL_NAME[advice])} ${starsHtml(best.stars)}</h3>
      <p>${t`${counts[advice]} fois dans tes ${analysed} dernières parties ${paceText()}`}.</p>
      ${trendNote(trendOf(advice, stats))}
      <p class="hint">${esc(GROUP_HELP[advice])}</p>
      <span class="meter" style="display:block;margin:12px 0 6px"><i style="width:${100 * best.share}%"></i></span>
      <small>${nextStar(best)}</small>
      <div class="two">
        <button data-go="erreurs-${advice}">${t`Voir les erreurs`}</button>
        <button class="main" data-go="seance-erreurs-${advice}">${t`M'entraîner`}</button>
      </div>
    </div>
    <div class="group" style="margin-top:10px">
      ${rows.join('')}
      ${link('profil', 'person', t`Mon profil`, t`Les fautes qui se répètent, et quand tu joues mal`)}
    </div>`;
}

/** Nouvelle version déjà téléchargée : iOS garde l'appli ouverte longtemps, autant le dire. */
const updateCard = () =>
  offline.hasUpdate
    ? `<button class="wide main" style="margin-bottom:12px" data-act="update">${t`Nouvelle version prête : l’ouvrir`}</button>`
    : '';

/** Nouveau joueur, ou compte sans partie récente. */
const emptyCard = () => `
  <div class="card" style="margin-top:12px">
    <h3>${t`Bienvenue ${esc(player())}`}</h3>
    <p>${esc(state.syncMessage)}</p>
    <p class="hint">${
      isSyncing()
        ? t`Tes parties arrivent, garde l’appli ouverte.`
        : t`Aucune partie trouvée pour l’instant. Joue une partie sur chess.com, ou commence par les exercices : tout le reste fonctionne déjà.`
    }</p>
  </div>`;

/** De quoi s'amuser tout de suite. */
const playTiles = () => `
  <h2>${t`Jouer`}</h2>
  <div class="tiles four">
    ${tile('jouer', 'robot', t`Contre l’ordi`, t`Huit personnages, tous les niveaux`)}
    ${tile('jeux', 'gamepad', t`Mini-jeux`, t`Une à trois minutes chacun`)}
    ${tile('problemes-jour', 'calendar', t`Problème du jour`, t`Le même toute la journée`)}
    ${tile('libre', 'pawn', t`Échiquier libre`, t`Joue les deux camps, avec l’avis du moteur`)}
  </div>`;

export function drawHome() {
  const game = newestGame();
  const latest = game && latestCard(game);
  return {
    title: t`Échecs`,
    html: `
      ${updateCard()}
      ${welcomeCard()}
      ${programCard()}
      ${games.size ? '' : emptyCard()}
      ${latest ? `<h2>${t`Ta dernière partie`}</h2>${latest.html}` : ''}
      ${playTiles()}
      ${flawCard(insightsSoon())}`,
    actions: { update: () => location.reload() },
    draw: latest?.draw,
  };
}
