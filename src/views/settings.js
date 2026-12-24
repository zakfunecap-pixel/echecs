// « Réglages » : tout ce qui se choisit une fois, rangé hors de l'accueil.
import { offline } from '../data/offline.js';
import { player } from '../data/player.js';
import { speedActions, speedCard } from '../data/speed.js';
import { $, esc } from '../dom.js';
import { funCard } from '../fun.js';
import { t } from '../i18n.js';
import { radarSwitch } from '../radar.js';
import { skinCard } from '../skin.js';
import { languageCard } from './language.js';
import { askPlayer, shareApp } from './player.js';

function offlineCard() {
  const { status, percent: done, size } = offline;
  const text = {
    loading: t`Je prépare l’appli pour fonctionner sans Internet : ${done} %. Garde-la ouverte.`,
    ready: t`Prêt : tu peux tout utiliser sans Internet.${size ? t` Place prise : ${Math.round(size / 1e6)} Mo.` : ''}`,
    missing: t`Pas encore prêt. Rouvre l’appli avec Internet pour finir le téléchargement.`,
  }[status];
  if (!text) return '';
  return `
    <h2>${t`Hors ligne`}</h2>
    <div class="card">
      <p style="margin:0">${text}</p>
      ${status === 'loading' ? `<span class="meter" style="display:block;margin-top:10px"><i style="width:${done}%"></i></span>` : ''}
    </div>`;
}

const playerCard = () => `
  <h2>${t`Joueur`}</h2>
  <div class="card">
    <p style="margin:0"><strong>${esc(player())}</strong>${t`. Chaque joueur a ses propres parties, analyses et progrès.`}</p>
    <div class="two">
      <button data-act="change">${t`Changer de joueur`}</button>
      <button data-act="share">${t`Partager l’appli`}</button>
    </div>
  </div>`;

export function drawSettings() {
  return {
    html: `
      ${playerCard()}
      <h2>${t`Apparence`}</h2>
      <div class="card">
        <div class="bd swatch" aria-hidden="true">${'<div></div><div class="d"></div>'.repeat(4)}</div>
        ${skinCard()}
        ${speedCard()}
      </div>
      ${languageCard()}
      ${funCard()}
      ${radarSwitch()}
      ${offlineCard()}
      <p class="fine">${t`Analyse : Stockfish 18 (GPLv3), calculée sur ton téléphone. Pièces : Cburnett, CC BY-SA 3.0. Problèmes et noms d’ouvertures : Lichess (CC0). Police : Nunito (OFL).`}</p>`,
    actions: {
      change: askPlayer,
      share: async () => {
        const isCopied = await shareApp();
        const button = $('page').querySelector('[data-act=share]');
        if (isCopied && button) button.textContent = t`Adresse copiée`;
      },
      ...speedActions(() => dispatchEvent(new Event('hashchange'))),
    },
  };
}
