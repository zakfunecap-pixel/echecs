// Écrans voisins sous un même onglet : « Problèmes / Mini-jeux », « Parties / Progrès / Adversaires ».
import { t } from '../i18n.js';

const GROUPS = {
  problemes: { problemes: t`Problèmes`, jeux: t`Mini-jeux` },
  parties: { parties: t`Mes parties`, progres: t`Progrès`, adversaires: t`Adversaires` },
};

/** @param {'problemes'|'parties'} group @param {string} current écran affiché */
export const subnav = (group, current) => `
  <nav class="seg subnav" aria-label="${t`Écrans voisins`}">${Object.entries(GROUPS[group])
    .map(
      ([hash, name]) =>
        `<button data-go="${hash}"${hash === current ? ' aria-current="page"' : ''}>${name}</button>`,
    )
    .join('')}</nav>`;
