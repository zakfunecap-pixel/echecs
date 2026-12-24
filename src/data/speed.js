// Vitesse à laquelle les coups se déroulent tout seuls, au choix dans « Réglages ».
import { PACE } from '../config.js';
import { t } from '../i18n.js';
import { readLocal, writeLocal } from './local.js';

const FACTOR = { lent: 1.5, normal: 1, rapide: 0.6 };
const NAME = { lent: t`Lente`, normal: t`Normale`, rapide: t`Rapide` };

let speed = readLocal('vitesse');
if (!FACTOR[speed]) speed = 'normal';

/** ms entre deux coups. */
export const pace = () => PACE * FACTOR[speed];

/** ms qu'une pièce met à rejoindre sa case quand le coup n'est pas celui que l'utilisateur vient de jouer. */
export const slideTime = () => 900 * FACTOR[speed];

/** Le temps entre deux coups, allongé quand un texte à lire accompagne le coup. */
export const readingTime = (text) =>
  Math.min(4500 * FACTOR[speed], Math.max(pace(), 40 * FACTOR[speed] * text.length));

export const speedCard = () => `
  <h3>${t`Vitesse des coups`}</h3>
  <div class="seg" role="group" aria-label="${t`Vitesse des coups`}">${Object.entries(NAME)
    .map(([key, name]) => `<button data-act="speed-${key}" aria-pressed="${key === speed}">${name}</button>`)
    .join('')}</div>`;

export const speedActions = (onChange) =>
  Object.fromEntries(
    Object.keys(FACTOR).map((key) => [
      `speed-${key}`,
      () => {
        speed = key;
        writeLocal('vitesse', key);
        onChange();
      },
    ]),
  );
