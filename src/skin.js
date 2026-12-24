// Apparence : clair, sombre ou comme le téléphone, et couleur de l'échiquier.
//
// Gardé dans data/local.js : look  'clair', 'sombre' ou 'auto' ; board  'vert', 'bois' ou 'bleu'.
// index.html les lit aussi, avant le premier affichage. Les couleurs sont dans themes/v2/theme.css.
import { readLocal, writeLocal } from './data/local.js';
import { t } from './i18n.js';

const CHOICES = {
  look: { clair: t`Clair`, sombre: t`Sombre`, auto: t`Automatique` },
  board: { vert: t`Vert`, bois: t`Bois`, bleu: t`Bleu` },
};
const NAME = { look: t`Fond`, board: t`Échiquier` };

const saved = (what) => {
  const value = readLocal(what);
  return CHOICES[what][value] ? value : Object.keys(CHOICES[what])[0];
};
const chosen = { look: saved('look'), board: saved('board') };

function apply() {
  Object.assign(document.documentElement.dataset, chosen);
  for (const button of document.querySelectorAll('[data-skin]'))
    button.setAttribute('aria-pressed', chosen[button.dataset.skin] === button.dataset.value);
}

/** Les réglages, pour l'écran « Réglages ». */
export const skinCard = () =>
  Object.entries(CHOICES)
    .map(
      ([what, values]) => `
        <h3>${NAME[what]}</h3>
        <div class="seg" role="group" aria-label="${NAME[what]}">${Object.entries(values)
          .map(
            ([value, name]) =>
              `<button data-skin="${what}" data-value="${value}" aria-pressed="${value === chosen[what]}">${name}</button>`,
          )
          .join('')}
        </div>`,
    )
    .join('');

export function initSkin() {
  apply();
  document.addEventListener('click', (event) => {
    const { skin, value } = event.target.closest('[data-skin]')?.dataset || {};
    if (!CHOICES[skin]?.[value]) return;
    chosen[skin] = value;
    writeLocal(skin, value);
    apply();
  });
}
