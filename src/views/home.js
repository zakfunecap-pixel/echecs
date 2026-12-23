// Accueil : quoi travailler aujourd'hui, la dernière partie, et où en est l'utilisateur.
import { paceText } from '../chess/pace.js';
import { drawBoard } from '../board.js';
import { plies, review } from '../chess/analysis.js';
import { conversionSoon } from '../chess/conversion.js';
import { HABITS, habitsSoon } from '../chess/habits.js';
import { GROUP_HELP, GROUP_NAME } from '../chess/mistakes.js';
import { ratings } from '../chess/trends.js';
import { currentStreak, DAILY_GOAL, doneToday } from '../data/activity.js';
import { player } from '../data/player.js';
import { isSyncing } from '../data/sync.js';
import { askPlayer, shareApp } from './player.js';
import { offline } from '../data/offline.js';
import { $, esc, formatDate, formatTime, icon, plural, recordOf, recordText, resultTag } from '../dom.js';
import { funCard } from '../fun.js';
import { insightsSoon, recentGames } from '../insights.js';
import { analyses, games, newestGame, state } from '../state.js';
import { correctionOf, habitText } from './profile.js';
import { link, weekDots } from './progress.js';
import { percentOf } from './winning.js';

const WEEK = 7 * 24 * 3600_000;
const RING = 2 * Math.PI * 26;

function ring(done) {
  const share = Math.min(1, done / DAILY_GOAL);
  return `
    <svg class="ring" viewBox="0 0 64 64" role="img" aria-label="${done} exercices sur ${DAILY_GOAL}">
      <circle cx="32" cy="32" r="26"/>
      <circle class="on" cx="32" cy="32" r="26" stroke-dasharray="${(RING * share).toFixed(1)} ${RING.toFixed(1)}"/>
      <text x="32" y="38">${share === 1 ? '✓' : done}</text>
    </svg>`;
}

function heroCard() {
  const done = doneToday();
  const streak = currentStreak();
  const text =
    done >= DAILY_GOAL
      ? 'Objectif du jour atteint. Tu peux continuer, ou revenir demain.'
      : done
        ? `Encore ${DAILY_GOAL - done} exercice${plural(DAILY_GOAL - done)} pour remplir ta journée.`
        : 'Tes propres fautes, tes ouvertures et ce que jouent tes adversaires : environ 10 minutes.';
  return `
    <div class="hero">
      <div class="top">
        <div>
          <span class="tag">${streak ? `${streak} jour${plural(streak)} d'affilée` : "Aujourd'hui"}</span>
          <h2>Ta séance du jour</h2>
          <p>${text}</p>
        </div>
        ${ring(done)}
      </div>
      ${weekDots()}
      <button class="big" data-go="seance-jour">${done ? 'Continuer' : 'Commencer'}</button>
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
      ? `Analyse en cours : ${Math.round((100 * progress.done) / progress.total)} %`
      : "Touche pour lancer l'analyse.";
  const isToday = new Date(game.end).toDateString() === new Date().toDateString();
  const day = isToday ? "Aujourd'hui" : `Le ${formatDate(game.end, 'long')}`;
  const html = `
    <button id="lastGame" class="card" data-game="${esc(game.id)}" ${report?.key ? `data-ply="${report.key.i + 1}"` : ''}>
      <span class="bd mini" data-latest></span>
      <span>
        <small>${day} à ${formatTime(game.end)}</small>
        <strong>${resultTag(game.outcome)} <span class="clip">${esc(game.opp)}</span></strong>
        <span class="text">${esc(text)}</span>
      </span>
    </button>
    ${
      report?.errors.length
        ? `<button class="wide" style="margin-top:8px" data-go="seance-partie-${esc(game.id)}">Corriger ${report.errors.length > 1 ? `mes ${report.errors.length} erreurs` : 'mon erreur'}</button>`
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
      ${tile('problemes', 'puzzle', 'Problèmes', 'Trouve le coup gagnant et fais monter ton score')}
      ${tile('seance-gaffe', 'shield', 'Coup sûr ou gaffe', 'Repérer le danger avant de jouer')}
      ${tile('eclair', 'bolt', 'Série éclair', 'Trois minutes de tactique')}
      ${tile('gagner', 'trophy', 'Gagner mes parties gagnées', missed ? `${missed} parties à rejouer` : 'Finir quand tu es devant')}
      ${tile('libre', 'pawn', 'Échiquier libre', 'Joue les deux camps, avec l’avis du moteur')}
      ${tile('defense', 'flag', 'Me défendre', 'Contre ce que jouent tes adversaires')}
    </div>`;
}

/** Les deux habitudes les plus coûteuses, tirées des parties. */
function profileCard(stats) {
  const profile = habitsSoon(stats);
  if (!profile?.habits.length) return '';
  const { total, corrected } = correctionOf(stats.errors);
  const rows = profile.habits
    .slice(0, 2)
    .map((habit) =>
      link(`seance-motif-${habit.key}`, 'target', HABITS[habit.key].title, habitText(habit, profile.mean)),
    );
  return `
    <h2>Ce que tes parties disent de toi</h2>
    <div class="group">${rows.join('')}</div>
    <button class="card" style="margin-top:10px" data-go="profil">
      <strong>${corrected} faute${plural(corrected)} corrigée${plural(corrected)} sur ${total}</strong>
      <span class="meter" style="display:block;margin:8px 0"><i style="width:${(100 * corrected) / total}%"></i></span>
      <small>Voir mon profil complet</small>
    </button>`;
}

function goalCard(stats) {
  if (!stats?.advice) return '';
  const { advice, counts, analysed } = stats;
  return `
    <h2>Ton objectif du moment</h2>
    <div class="card">
      <h3>${esc(GROUP_NAME[advice])}</h3>
      <p>${esc(GROUP_HELP[advice])}</p>
      <p class="hint">C'est ton erreur n° 1 : ${counts[advice]} fois dans tes ${analysed} dernières parties ${paceText()}.</p>
      <div class="two">
        <button data-go="erreurs-${advice}">Voir les erreurs</button>
        <button class="main" data-go="seance-erreurs-${advice}">M'entraîner</button>
      </div>
    </div>`;
}

function levelCard() {
  const all = [...games.values()];
  const week = all.filter((game) => game.end > Date.now() - WEEK);
  const curves = ratings(all).slice(0, 2);
  if (!curves.length && !week.length) return '';
  const conversion = conversionSoon(recentGames());
  const cells = curves.map(
    ({ pace, current, change }) => `
      <div><b>${current}</b><span>${esc(pace)}${change ? ` <em class="${change > 0 ? 'good' : 'bad'}">${change > 0 ? '+' : ''}${change}</em>` : ''}</span></div>`,
  );
  if (conversion?.total) {
    cells.push(`<div><b>${percentOf(conversion)} %</b><span>avantages gagnés</span></div>`);
  }
  return `
    <h2>Où tu en es</h2>
    <button class="card" data-go="progres">
      <div class="nums" style="margin-top:0">${cells.join('')}</div>
      <p class="hint" style="margin-top:12px">${
        week.length
          ? `Cette semaine : ${week.length} partie${plural(week.length)}, ${recordText(recordOf(week))}.`
          : 'Aucune partie cette semaine.'
      } Voir mes progrès</p>
    </button>`;
}

/** Nouvelle version déjà téléchargée : iOS garde l'appli ouverte longtemps, autant le dire. */
const updateCard = () =>
  offline.hasUpdate
    ? '<button class="wide main" style="margin-bottom:12px" data-act="update">Nouvelle version prête : l’ouvrir</button>'
    : '';

function offlineCard() {
  const { status, percent, size } = offline;
  const text = {
    loading: `Je prépare l’appli pour fonctionner sans Internet : ${percent} %. Garde-la ouverte.`,
    ready: `Prêt : tu peux tout utiliser sans Internet.${size ? ` Place prise : ${Math.round(size / 1e6)} Mo.` : ''}`,
    missing: 'Pas encore prêt. Rouvre l’appli avec Internet pour finir le téléchargement.',
  }[status];
  if (!text) return '';
  return `
    <h2>Hors ligne</h2>
    <div class="card">
      <p style="margin:0">${text}</p>
      ${status === 'loading' ? `<span class="meter" style="display:block;margin-top:10px"><i style="width:${percent}%"></i></span>` : ''}
    </div>`;
}

/** Nouveau joueur, ou compte sans partie récente. */
const emptyCard = () => `
  <div class="card">
    <h3>Bienvenue ${esc(player())}</h3>
    <p>${esc(state.syncMessage)}</p>
    <p class="hint">${
      isSyncing()
        ? 'Tes parties arrivent, garde l’appli ouverte.'
        : 'Aucune partie trouvée pour l’instant. Joue une partie sur chess.com, ou commence par les exercices : tout le reste fonctionne déjà.'
    }</p>
  </div>`;

const playerCard = () => `
  <h2>Joueur</h2>
  <div class="card">
    <p style="margin:0"><strong>${esc(player())}</strong>. Chaque joueur a ses propres parties, analyses et progrès.</p>
    <div class="two">
      <button data-act="change">Changer de joueur</button>
      <button data-act="share">Partager l’appli</button>
    </div>
  </div>`;

export function drawHome() {
  const game = newestGame();
  const latest = game && latestCard(game);
  const stats = insightsSoon();
  return {
    title: 'Échecs',
    html: `
      ${updateCard()}
      ${heroCard()}
      ${games.size ? '' : emptyCard()}
      ${latest ? `<h2>Ta dernière partie</h2>${latest.html}` : ''}
      ${profileCard(stats)}
      ${goalCard(stats)}
      <h2>S'entraîner</h2>
      ${trainingTiles()}
      ${levelCard()}
      ${funCard()}
      ${playerCard()}
      ${offlineCard()}`,
    actions: {
      update: () => location.reload(),
      change: askPlayer,
      share: async () => {
        const isCopied = await shareApp();
        const button = $('page').querySelector('[data-act=share]');
        if (isCopied && button) button.textContent = 'Adresse copiée';
      },
    },
    draw: latest?.draw,
  };
}
