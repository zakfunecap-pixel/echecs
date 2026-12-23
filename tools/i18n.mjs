// Textes à traduire : trouve les t`…` du code, les textes des contenus et ceux de index.html.
//
//   node tools/i18n.mjs            liste les textes sans traduction arabe
//   node tools/i18n.mjs --unused   liste les traductions qui ne servent plus
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

/** Note écrite dans une suite de coups : « d4 {Un pion au centre.} ». */
const NOTE = /\{(?! )([^{}\n]{2,}?)\}(?=[ '"`])/g;

/** Lit un gabarit à partir de son premier caractère. @returns {[string, number, string[]]} clé, fin, expressions */
function readTemplate(source, start) {
  let key = '';
  let count = 0;
  let i = start;
  const inside = [];
  while (source[i] !== '`') {
    if (source[i] === '\\') {
      key += source[i + 1];
      i += 2;
    } else if (source.startsWith('${', i)) {
      const from = (i += 2);
      for (let depth = 1; depth; i++) {
        if (source[i] === '`') i = readTemplate(source, i + 1)[1];
        else if (source[i] === '{') depth++;
        else if (source[i] === '}') depth--;
        else if (source[i] === "'") while (source[++i] !== "'") if (source[i] === '\\') i++;
      }
      inside.push(source.slice(from, i - 1));
      key += `{${count++}}`;
    } else key += source[i++];
  }
  return [key, i, inside];
}

/** Clés des t`…` d'un fichier, y compris ceux placés à l'intérieur d'un autre. */
export function keysOf(source) {
  const keys = [];
  for (const { index } of source.matchAll(/(?<![\w$.])t`/g)) keys.push(readTemplate(source, index + 2)[0]);
  return keys;
}

function filesIn(folder) {
  return readdirSync(new URL(folder, root), { recursive: true })
    .filter((name) => name.endsWith('.js') && !name.startsWith('i18n'))
    .map((name) => `${folder}${name}`);
}

function openingTexts() {
  const source = read('src/chess/openings.js');
  const texts = [...source.matchAll(NOTE)].map(([, note]) => note);
  for (const [, , text] of source.matchAll(/(?:name|idea|plan): *\n?\s*(['"])(.*?)\1,/g)) texts.push(text);
  for (const [, , text] of source.matchAll(/^\s+\[?\s*(['"])(.*?)\1,\s*$/gm))
    if (!text.includes('{')) texts.push(text);
  return texts.map((text) => text.replaceAll("\\'", "'"));
}

function lessonNotes() {
  return [...read('src/chess/themes.js').matchAll(NOTE)]
    .map(([, note]) => note)
    .filter((note) => / /.test(note) && !note.includes('${'));
}

function pageTexts() {
  const html = read('index.html')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '');
  const body = html.slice(html.indexOf('<body>'));
  const flat = (text) => text.replace(/\s+/g, ' ').trim();
  const texts = [...body.matchAll(/>([^<>]+)</g)].map(([, text]) => flat(text));
  const labels = [...body.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)].map(([, text]) => flat(text));
  return [html.match(/<title>(.*?)<\/title>/)[1], ...texts, ...labels].filter((text) =>
    /[a-zà-ÿ]/i.test(text),
  );
}

/** @returns {string[]} toutes les clés, sans doublon, dans l'ordre des fichiers */
export const allKeys = () => [
  ...new Set([
    ...pageTexts(),
    ...filesIn('src/').flatMap((path) => keysOf(read(path))),
    ...openingTexts(),
    ...lessonNotes(),
  ]),
];

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: words } = await import('../src/i18n/ar.js');
  const keys = allKeys();
  if (process.argv.includes('--unused')) {
    const used = new Set(keys);
    for (const key of Object.keys(words)) if (!used.has(key)) console.log(key);
  } else for (const key of keys) if (!(key in words)) console.log(key);
}
