// « Me défendre » : les ouvertures que les adversaires jouent, et les positions à préparer.
import { drawBoard } from '../board.js';
import { facedOpenings } from '../chess/defence.js';
import { OPENINGS } from '../chess/openings.js';
import { ENOUGH_GAMES } from '../chess/repertoire.js';
import { followedRivals } from '../data/history.js';
import { $, moveChips, esc, icon, plural } from '../dom.js';
import { positionsToDefend, recentGames } from '../insights.js';
import { capital, spoken } from '../chess/words.js';
import { percent, t } from '../i18n.js';

const SHOWN = 6;

function openingRow({ id, count, score, expected, opponents }, followed) {
  const names = opponents.filter((name) => followed.includes(name)).slice(0, 3);
  const isWeak = count >= ENOUGH_GAMES && expected - score >= 0.05;
  return `
    <button class="row plain" data-go="ouverture-${id}">
      <span>
        <strong>${esc(OPENINGS[id].name)}</strong>
        <small ${isWeak ? 'class="bad"' : ''}>${t`${count} partie${plural(count)}, ${percent(score)} des points pour toi`}</small>
        ${names.length ? `<small>${t`Dans tes parties contre ${esc(names.join(', '))}`}</small>` : ''}
      </span>
      ${icon('next')}
    </button>`;
}

function positionRow({ key, path, count, elsewhere, score, blunders, habit }, i) {
  const facts = [
    count
      ? t`Vue ${count} fois, ${percent(score)} des points pour toi.`
      : t`Vue ${elsewhere} fois chez tes adversaires.`,
    blunders ? t`${blunders} grosse${plural(blunders)} erreur${plural(blunders)} ici.` : '',
    habit ? t`D'habitude, tu joues ${spoken(habit)}.` : '',
  ];
  return `
    <button class="row" data-go="seance-position-${encodeURIComponent(key)}">
      <span class="bd mini" data-board="${i}"></span>
      <span><strong>${esc(capital(spoken(path.at(-1).san)))}</strong><small>${moveChips(path)}</small><small>${esc(facts.filter(Boolean).join(' '))}</small></span>
      ${icon('next')}
    </button>`;
}

export async function drawDefence() {
  const followed = followedRivals();
  const [openings, positions] = [await facedOpenings(recentGames()), await positionsToDefend()];
  const shown = positions.slice(0, SHOWN);
  const section = (title, side) => {
    const rows = openings.filter((opening) => opening.side === side).slice(0, SHOWN);
    return rows.length
      ? `<h2>${title}</h2><div class="group">${rows.map((row) => openingRow(row, followed)).join('')}</div>`
      : '';
  };
  const html = `
    <p>${t`Ici, tout part de ce que tes adversaires jouent vraiment contre toi. Plus tu joues, plus la liste se précise.`}</p>
    ${positions.length ? `<button class="main big" style="margin-top:16px" data-go="seance-defense">${t`M’entraîner à répondre`}</button>` : ''}
    ${
      shown.length
        ? `<h2>${t`Les positions à préparer`}</h2>
          <p class="hint">${t`Elles reviennent souvent. Celles où tu perds le plus de points sont en premier.`}</p>
          <div class="group" style="margin-top:12px">${shown.map(positionRow).join('')}</div>`
        : `<p class="empty">${t`Il me faut un peu plus de parties pour trouver les positions qui reviennent.`}</p>`
    }
    ${section(t`Quand ils ont les blancs`, 'b')}
    ${section(t`Quand ils ont les noirs`, 'w')}
    ${
      followed.length
        ? `<h2>${t`Contre un adversaire précis`}</h2>
          <div class="group">${followed
            .map(
              (name) => `
                <button class="row plain" data-go="seance-defense-${encodeURIComponent(name)}">
                  <span><strong>${esc(name)}</strong><small>${t`S'entraîner contre ses débuts`}</small></span>${icon('next')}
                </button>`,
            )
            .join('')}</div>`
        : ''
    }`;
  const draw = () => {
    for (const element of $('page').querySelectorAll('[data-board]')) {
      const { fen, path, side } = shown[element.dataset.board];
      drawBoard({ element, fen, last: path.at(-1), flip: side === 'b' });
    }
  };
  return { html, draw };
}
