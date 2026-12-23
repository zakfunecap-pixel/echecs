// « Mon profil » : les fautes qui se répètent dans les parties de l'utilisateur, et quand il joue moins bien.
import { paceText } from '../chess/pace.js';
import { HABITS, habitsFrom, takenName, takerName } from '../chess/habits.js';
import { reviewOf } from '../data/progress.js';
import { esc, plural } from '../dom.js';
import { insights } from '../insights.js';
import { errorId } from './errors.js';
import { link } from './progress.js';
import { percent, t } from '../i18n.js';

const decimal = (value) => value.toFixed(1).replace('.', ',');
const FEW = 20; // parties : en dessous, on le signale

/** Fautes corrigées au moins une fois, et fautes ratées en exercice. */
export function correctionOf(errors) {
  const reviews = errors.map((error) => reviewOf(errorId(error)));
  return {
    total: errors.length,
    corrected: reviews.filter((review) => review.level > 0).length,
    failed: reviews.filter((review) => review.tries && !review.level).length,
  };
}

export const habitText = ({ key, count, rate }, mean) =>
  t`Tu fais ${decimal(rate)} grosses erreurs pour 100 coups ${HABITS[key].when}, contre ${decimal(mean)} en moyenne. Cela fait ${count} fautes.`;

const habitCard = (habit, i, mean) => `
  <div class="card">
    <span class="tag">${i + 1}</span>
    <h3>${esc(HABITS[habit.key].title)}</h3>
    <p>${esc(habitText(habit, mean))}</p>
    <div class="versus" aria-hidden="true">
      <span>${t`Ici`}</span><i style="width:${Math.min(100, (100 * habit.rate) / (3 * mean))}%"></i>
      <span>${t`Moyenne`}</span><i class="mean" style="width:${100 / 3}%"></i>
    </div>
    <p><strong>${t`Le réflexe :`}</strong> ${esc(HABITS[habit.key].advice)}</p>
    <button class="main wide" style="margin-top:12px" data-go="seance-motif-${habit.key}">${t`Refaire ces coups`}</button>
  </div>`;

const MOMENTS = [
  ['apres-gain', t`Juste après une victoire ou une nulle`],
  ['apres-defaite', t`Juste après une défaite`],
  ['deux-defaites', t`Après deux défaites de suite`],
  ['debut-seance', t`Tes trois premières parties`],
  ['longue-seance', t`À partir de la quatrième`],
  ['blancs', t`Avec les blancs`],
  ['noirs', t`Avec les noirs`],
  ['matin', t`Le matin`],
  ['apres-midi', t`L'après-midi`],
  ['soir', t`Le soir`],
  ['nuit', t`La nuit`],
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
    return t`Après une défaite, tu marques ${percent(after.score)} des points, contre ${percent(fresh.score)} après un bon résultat. Fais une pause, ou corrige la partie perdue avant d'en relancer une.`;
  }
  if (long?.count >= FEW && early?.count >= FEW && early.score - long.score >= 0.08) {
    return t`Tu joues moins bien à partir de la quatrième partie de suite : ${percent(long.score)} des points, contre ${percent(early.score)} au début. Trois parties, puis une pause.`;
  }
  return '';
}

export async function drawProfile() {
  const stats = await insights();
  const profile = await habitsFrom(stats);
  if (!profile.missed) {
    return `<p class="empty">${t`Il me faut des parties ${paceText()} analysées pour dresser ton profil. Garde l’appli ouverte, elles arrivent.`}</p>`;
  }
  const { habits, mean, taken, taker, punished, moments } = profile;
  const { total, corrected, failed } = correctionOf(stats.errors);
  const advice = momentAdvice(moments);
  const rows = MOMENTS.filter(([key]) => moments[key]?.count >= 5).map(([key, name]) => {
    const { count, score, expected } = moments[key];
    const gap = score - expected;
    const color = count >= FEW && gap >= 0.04 ? 'good' : count >= FEW && gap <= -0.04 ? 'bad' : '';
    return `
      <div class="row plain">
        <span><strong>${name}</strong><small>${t`${count} partie${plural(count)}${count < FEW ? t`, trop peu pour être sûr` : ''}`}</small></span>
        <span class="end"><strong class="${color}">${percent(score)}</strong>${t`attendu ${percent(expected)}`}</span>
      </div>`;
  });
  return `
    <p>${t`Tout vient de tes ${stats.analysed} dernières parties ${paceText()} analysées : ${profile.played} coups, dont ${profile.missed} grosses erreurs.`}</p>
    <div class="card" style="margin-top:14px">
      <h2>${t`${corrected} faute${plural(corrected)} corrigée${plural(corrected)} sur ${total}`}</h2>
      <div class="meter"><i style="width:${(100 * corrected) / total}%"></i></div>
      <p class="hint" style="margin-top:10px">${failed ? t`${failed} ratée${plural(failed)}, à refaire.` : t`Une faute est corrigée quand tu trouves le bon coup dans la même position.`}</p>
    </div>
    <h2>${t`Les fautes qui se répètent`}</h2>
    ${
      habits
        .slice(0, 4)
        .map((habit, i) => habitCard(habit, i, mean))
        .join('') ||
      `<p class="note">${t`Aucune situation ne ressort nettement : tes erreurs sont réparties.`}</p>`
    }
    ${
      punished >= 15
        ? `<h2>${t`Ce que tu te fais prendre`}</h2>
          <p>${t`Après une grosse erreur, ton adversaire a pris une pièce tout de suite ${punished} fois. Le plus souvent : ${takenName(taken[0])} (${taken[1]} fois). Et c'est surtout ${takerName(taker[0])} adverse qui prend (${taker[1]} fois) : garde un œil dessus à chaque coup.`}</p>`
        : ''
    }
    <h2>${t`Quand tu joues bien, quand tu joues mal`}</h2>
    ${advice ? `<p class="note">${esc(advice)}</p>` : ''}
    <p class="hint" style="margin-top:10px">${t`Part des points marqués. « Attendu » tient compte du classement de tes adversaires.`}</p>
    <div class="group" style="margin-top:12px">${rows.join('')}</div>
    <h2>${t`Aller plus loin`}</h2>
    <div class="group">
      ${link('erreurs', 'target', t`Mes erreurs par type`, t`Pièces en prise, tactiques, mats…`)}
      ${link('temps', 'clock', t`Mon temps`, t`Ce que ta pendule dit de tes erreurs`)}
      ${link('gagner', 'trophy', t`Gagner mes parties gagnées`, t`Les parties où tu étais devant`)}
    </div>`;
}
