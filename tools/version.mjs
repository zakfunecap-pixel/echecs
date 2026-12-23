// Prépare une mise en ligne : change le numéro de version de tous les fichiers de l'appli.
//
// Les téléphones gardent les fichiers en mémoire. Sans nouveau numéro, un ancien fichier pourrait se
// mélanger aux nouveaux pendant quelques minutes et bloquer l'appli.  Usage : npm run release
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const page = 'index.html';
const html = readFileSync(page, 'utf8');
const version = Number(html.match(/style\.css\?v=(\d+)/)?.[1] || 0) + (process.argv[2] === '--same' ? 0 : 1);

const files = readdirSync('src', { recursive: true })
  .map((file) => `./src/${file.replaceAll('\\', '/')}`)
  .filter((file) => file.endsWith('.js'))
  .concat('./vendor/chess.js')
  .sort();
const imports = Object.fromEntries(files.map((file) => [file, `${file}?v=${version}`]));
const map = `<script type="importmap">\n${JSON.stringify({ imports }, null, 2)}\n</script>`;

writeFileSync(
  page,
  html
    .replace(
      /<!-- versions:start -->[\s\S]*<!-- versions:end -->/,
      `<!-- versions:start -->\n${map}\n<!-- versions:end -->`,
    )
    .replace(/style\.css(\?v=\d+)?"/, `style.css?v=${version}"`)
    // Le fichier du style affiché, s'il y en a un en plus de style.css.
    .replace(/theme\.css(\?v=\d+)?"/, `theme.css?v=${version}"`)
    .replace(/src\/app\.js(\?v=\d+)?"><\/script>/, `src/app.js?v=${version}"></script>`),
);
// Le mode hors ligne garde exactement les fichiers de cette version.
const data = readdirSync('data').filter((file) => file.endsWith('.json'));
const theme = readdirSync('themes', { recursive: true, withFileTypes: true })
  .filter((file) => file.isFile() && !file.name.endsWith('.txt'))
  .map((file) => `./${file.parentPath.replaceAll('\\', '/')}/${file.name}`)
  .map((file) => (file.endsWith('theme.css') ? `${file}?v=${version}` : file))
  .sort();
const kept = [
  `./style.css?v=${version}`,
  './icon.png',
  './vendor/pieces.svg',
  ...theme,
  './vendor/stockfish/stockfish.js',
  ...data.map((file) => `./data/${file}`),
  ...Object.values(imports),
];
const worker = 'sw.js';
writeFileSync(
  worker,
  readFileSync(worker, 'utf8').replace(
    /\/\* versions:start \*\/[\s\S]*\/\* versions:end \*\//,
    `/* versions:start */\nconst VERSION = ${version};\nconst FILES = [\n${kept.map((file) => `  '${file}',\n`).join('')}];\n/* versions:end */`,
  ),
);
console.log(`Version ${version} : ${files.length} modules.`);
