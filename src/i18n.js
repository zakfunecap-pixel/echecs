// Langue de l'appli : français, ou arabe avec l'écran de droite à gauche.
//
// Le français est écrit dans le code : t`Tu as ${count} parties`. Le même texte, avec {0} à la place de la
// première valeur, sert de clé dans i18n/ar.js. Un texte sans traduction reste en français, et
// tests/unit/i18n.test.js signale ce qui manque.
//
// Gardé dans localStorage : langue  'fr' ou 'ar'. Changer de langue recharge la page.

export const LANGUAGES = { fr: 'Français', ar: 'العربية' };

function savedLanguage() {
  try {
    const saved = localStorage.getItem('langue');
    if (LANGUAGES[saved]) return saved;
  } catch {
    // pas de stockage : tests, ou navigation privée
  }
  return 'fr';
}

export const language = savedLanguage();
export const isArabic = language === 'ar';

/** Textes arabes, chargés seulement si besoin. Les autres modules attendent : ils traduisent dès leur chargement. */
const words = isArabic ? (await import('./i18n/ar.js')).default : null;

const fill = (text, values) => text.replace(/\{(\d)\}/g, (_, i) => values[i]);

/** Clé d'un texte à trous : « Tu as {0} parties ». */
export const keyOf = (strings) => strings.reduce((key, part, i) => `${key}{${i - 1}}${part}`);

/** Texte écrit dans le code : t`Tu as ${count} parties`. */
export function t(strings, ...values) {
  const key = keyOf(strings);
  const found = words?.[key] ?? key;
  return typeof found === 'function' ? found(...values) : fill(found, values);
}

/** Texte venu d'une liste ou d'un fichier de contenu, sans valeur à insérer. */
export const tr = (text) => words?.[text] ?? text;

/** Langue des dates : les chiffres restent ceux de l'échiquier (1, 2, 3), comme au Maroc. */
export const locale = isArabic ? 'ar-MA-u-nu-latn' : 'fr-FR';

/** Enregistre la langue puis recharge l'appli. */
export function chooseLanguage(id) {
  if (!LANGUAGES[id] || id === language) return;
  try {
    localStorage.setItem('langue', id);
  } catch {
    return; // stockage refusé : la langue ne tiendrait pas
  }
  location.reload();
}
