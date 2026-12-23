// Style de l'appli : « club » (échiquier vert et crème, fond clair) ou « recre » (bleu et jaune).
// Le premier se pose par-dessus le second : il suffit de l'allumer ou de l'éteindre.
//
// Gardé dans localStorage : style  'club' ou 'recre'. index.html le lit aussi, avant le premier affichage.
import { $ } from './dom.js';
import { t } from './i18n.js';

const SKINS = {
  club: { name: t`Club (vert)`, bar: '#4a8233' },
  recre: { name: t`Récré (bleu)`, bar: '#1273d6' },
};

function savedSkin() {
  try {
    if (localStorage.getItem('style') === 'recre') return 'recre';
  } catch {
    // stockage refusé : style de départ
  }
  return 'club';
}

let skin = savedSkin();

function apply() {
  $('skin').media = skin === 'club' ? 'all' : 'not all';
  for (const meta of document.querySelectorAll('[name=theme-color]')) meta.content = SKINS[skin].bar;
  for (const button of document.querySelectorAll('[data-skin]'))
    button.setAttribute('aria-pressed', button.dataset.skin === skin);
}

/** Le réglage, pour l'accueil. */
export const skinCard = () => `
  <h2>${t`Style`}</h2>
  <div class="seg" role="group" aria-label="${t`Style`}">${Object.entries(SKINS)
    .map(([id, { name }]) => `<button data-skin="${id}" aria-pressed="${id === skin}">${name}</button>`)
    .join('')}
  </div>`;

export function initSkin() {
  apply();
  document.addEventListener('click', (event) => {
    const wanted = event.target.closest('[data-skin]')?.dataset.skin;
    if (!SKINS[wanted]) return;
    skin = wanted;
    try {
      localStorage.setItem('style', skin);
    } catch {
      // stockage refusé : le choix tient jusqu'à la fermeture
    }
    apply();
  });
}
