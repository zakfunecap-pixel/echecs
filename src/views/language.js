// Choix de la langue : à l'accueil, et au premier lancement avant même le pseudo.
import { chooseLanguage, language, LANGUAGES, t } from '../i18n.js';

/** Un bouton par langue, écrit dans cette langue : on retrouve la sienne même depuis l'autre. */
export const languageButtons = () => `
  <div class="seg language" role="group" aria-label="${t`Langue`}">${Object.entries(LANGUAGES)
    .map(
      ([id, name]) =>
        `<button type="button" lang="${id}" data-language="${id}" aria-pressed="${id === language}">${name}</button>`,
    )
    .join('')}
  </div>`;

export const languageCard = () => `<h2>${t`Langue`}</h2>${languageButtons()}`;

export function initLanguage() {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-language]');
    if (button) chooseLanguage(button.dataset.language);
  });
}
