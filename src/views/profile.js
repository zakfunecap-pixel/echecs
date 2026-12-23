// « Mon profil » : les fautes qui se répètent dans les parties de l'utilisateur, et quand il joue moins bien.
import { paceText } from '../chess/pace.js';
import { HABITS, habitsFrom, takenName, takerName } from '../chess/habits.js';
import { isDue, reviewOf } from '../data/progress.js';
import { esc, plural } from '../dom.js';
import { insights } from '../insights.js';
import { errorId } from './errors.js';
import { link } from './progress.js';

const decimal = (value) => value.toFixed(1).replace('.', ',');
const percent = (value) => `${Math.round(100 * value)} %`;
const FEW = 20; // parties : en dessous, on le signale

/** Fautes corrigées au moins une fois, et fautes à revoir aujourd'hui. */
export function correctionOf(errors) {
  const reviews = errors.map((error) => reviewOf(errorId(error)));
  return {
    total: errors.length,
    corrected: reviews.filter((review) => review.level > 0).length,
    due: errors.filter((error) => reviewOf(errorId(error)).tries && isDue(errorId(error))).length,
  };
}

export const habitText = ({ key, count, rate }, mean) =>
  `Tu fais ${decimal(rate)} grosses erreurs pour 100 coups ${HABITS[key].when}, contre ${decimal(mean)} en moyenne. Cela fait ${count} fautes.`;

const habitCard = (habit, i, mean) => `
  <div class="card">
    <span class="tag">${i + 1}</span>
    <h3>${esc(HABITS[habit.key].title)}</h3>
    <p>${esc(habitText(habit, mean))}</p>
    <div class="versus" aria-hidden="true">
      <span>Ici</span><i style="width:${Math.min(100, (100 * habit.rate) / (3 * mean))}%"></i>
      <span>Moyenne</span><i class="mean" style="width:${100 / 3}%"></i>
    </div>
    <p><strong>Le réflexe :</strong> ${esc(HABITS[habit.key].advice)}</p>
    <button class="main wide" style="margin-top:12px" data-go="seance-motif-${habit.key}">Refaire ces coups</button>
  </div>`;

const MOMENTS = [
  ['apres-gain', 'Juste après une victoire ou une nulle'],
  ['apres-defaite', 'Juste après une défaite'],
  ['deux-defaites', 'Après deux défaites de suite'],
  ['debut-seance', 'Tes trois premières parties'],
  ['longue-seance', 'À partir de la quatrième'],
  ['blancs', 'Avec les blancs'],
  ['noirs', 'Avec les noirs'],
  ['matin', 'Le matin'],
  ['apres-midi', "L'après-midi"],
  ['soir', 'Le soir'],
  ['nuit', 'La nuit'],
];

/** Conseil sur le moment où jouer, seulement si l'écart est net. */
function momentAdvice(moments) {
  const {
    'apres-defaite': after,
    'apres-gain': fresh,
    'longue-seance': long,
    'debut-seance': early,
  } = moments;
  if (after?.count >= FEW && fresh?.count >= FEW && fresh.score - after.score >= 0.08) {
    return `Après une défaite, tu marques ${percent(after.score)} des points, contre ${percent(fresh.score)} après un bon résultat. Fais une pause, ou corrige la partie perdue avant d'en relancer une.`;
  }
  if (long?.count >= FEW && early?.count >= FEW && early.score - long.score >= 0.08) {
    return `Tu joues moins bien à partir de la quatrième partie de suite : ${percent(long.score)} des points, contre ${percent(early.score)} au début. Trois parties, puis une pause.`;
  }
  return '';
}

export async function drawProfile() {
  const stats = await insights();
  const profile = await habitsFrom(stats);
  if (!profile.missed) {
    return `<p class="empty">Il me faut des parties ${paceText()} analysées pour dresser ton profil. Garde l’appli ouverte, elles arrivent.</p>`;
  }
  const { habits, mean, taken, taker, punished, moments } = profile;
  const { total, corrected, due } = correctionOf(stats.errors);
  const advice = momentAdvice(moments);
  const rows = MOMENTS.filter(([key]) => moments[key]?.count >= 5).map(([key, name]) => {
    const { count, score, expected } = moments[key];
    const gap = score - expected;
    const color = count >= FEW && gap >= 0.04 ? 'good' : count >= FEW && gap <= -0.04 ? 'bad' : '';
    return `
      <div class="row plain">
        <span><strong>${name}</strong><small>${count} partie${plural(count)}${count < FEW ? ', trop peu pour être sûr' : ''}</small></span>
        <span class="end"><strong class="${color}">${percent(score)}</strong>attendu ${percent(expected)}</span>
      </div>`;
  });
  return `
    <p>Tout vient de tes ${stats.analysed} dernières parties ${paceText()} analysées : ${profile.played} coups, dont ${profile.missed} grosses erreurs.</p>
    <div class="card" style="margin-top:14px">
      <h2>${corrected} faute${plural(corrected)} corrigée${plural(corrected)} sur ${total}</h2>
      <div class="meter"><i style="width:${(100 * corrected) / total}%"></i></div>
      <p class="hint" style="margin-top:10px">${due ? `${due} à revoir aujourd'hui.` : 'Une faute est corrigée quand tu trouves le bon coup dans la même position.'}</p>
    </div>
    <h2>Les fautes qui se répètent</h2>
    ${
      habits
        .slice(0, 4)
        .map((habit, i) => habitCard(habit, i, mean))
        .join('') || '<p class="note">Aucune situation ne ressort nettement : tes erreurs sont réparties.</p>'
    }
    ${
      punished >= 15
        ? `<h2>Ce que tu te fais prendre</h2>
          <p>Après une grosse erreur, ton adversaire a pris une pièce tout de suite ${punished} fois. Le plus souvent : ${takenName(taken[0])} (${taken[1]} fois). Et c'est surtout ${takerName(taker[0])} adverse qui prend (${taker[1]} fois) : garde un œil dessus à chaque coup.</p>`
        : ''
    }
    <h2>Quand tu joues bien, quand tu joues mal</h2>
    ${advice ? `<p class="note">${esc(advice)}</p>` : ''}
    <p class="hint" style="margin-top:10px">Part des points marqués. « Attendu » tient compte du classement de tes adversaires.</p>
    <div class="group" style="margin-top:12px">${rows.join('')}</div>
    <h2>Aller plus loin</h2>
    <div class="group">
      ${link('erreurs', 'target', 'Mes erreurs par type', 'Pièces en prise, tactiques, mats…')}
      ${link('temps', 'clock', 'Mon temps', 'Ce que ta pendule dit de tes erreurs')}
      ${link('gagner', 'trophy', 'Gagner mes parties gagnées', 'Les parties où tu étais devant')}
    </div>`;
}
