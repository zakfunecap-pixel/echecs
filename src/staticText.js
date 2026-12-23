// Textes écrits dans index.html : traduits une fois, à l'ouverture, avant que les écrans ne se remplissent.
import { isArabic, language, tr } from './i18n.js';

const ATTRIBUTES = ['aria-label', 'placeholder'];

/** Texte sans les retours à la ligne du fichier HTML : c'est la clé de traduction. */
export const flat = (text) => text.replace(/\s+/g, ' ').trim();

export function translatePage() {
  if (isArabic) {
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const node = texts.currentNode;
      const key = flat(node.data);
      if (key && node.parentElement.tagName !== 'SCRIPT')
        node.data = node.data.replace(node.data.trim(), tr(key));
    }
    for (const name of ATTRIBUTES)
      for (const element of document.querySelectorAll(`[${name}]`))
        element.setAttribute(name, tr(flat(element.getAttribute(name))));
    document.title = tr(document.title);
  }
  document.documentElement.lang = language;
  document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
  document.documentElement.classList.add('ready');
}
