// Prépare data/noms-ouvertures.json : position → nom français de l'ouverture.
// Source : https://github.com/lichess-org/chess-openings (CC0), fichiers a.tsv à e.tsv.
//
//   node tools/select-openings.mjs <dossier contenant les .tsv>
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bookKey } from '../src/chess/book.js';
import { Chess } from '../vendor/chess.js';

const FAMILIES = {
  'Sicilian Defense': 'Défense sicilienne',
  'Ruy Lopez': 'Partie espagnole',
  'French Defense': 'Défense française',
  "Queen's Gambit": 'Gambit dame',
  "Queen's Gambit Declined": 'Gambit dame refusé',
  "Queen's Gambit Accepted": 'Gambit dame accepté',
  'Italian Game': 'Partie italienne',
  'English Opening': 'Partie anglaise',
  "King's Gambit": 'Gambit roi',
  "King's Gambit Accepted": 'Gambit roi accepté',
  "King's Gambit Declined": 'Gambit roi refusé',
  "King's Indian Defense": 'Défense est-indienne',
  "King's Indian Attack": 'Attaque est-indienne',
  "Queen's Indian Defense": 'Défense ouest-indienne',
  'Nimzo-Indian Defense': 'Défense nimzo-indienne',
  'Bogo-Indian Defense': 'Défense bogo-indienne',
  'Old Indian Defense': 'Vieille indienne',
  'Indian Defense': 'Défense indienne',
  "Queen's Pawn Game": 'Partie du pion dame',
  "King's Pawn Game": 'Partie du pion roi',
  'Slav Defense': 'Défense slave',
  'Semi-Slav Defense': 'Défense semi-slave',
  'Dutch Defense': 'Défense hollandaise',
  'Scotch Game': 'Partie écossaise',
  'Four Knights Game': 'Partie des quatre cavaliers',
  'Three Knights Opening': 'Partie des trois cavaliers',
  'Scandinavian Defense': 'Défense scandinave',
  'Vienna Game': 'Partie viennoise',
  'Vienna Gambit': 'Gambit viennois',
  "Bishop's Opening": 'Partie du fou',
  'Modern Defense': 'Défense moderne',
  'Catalan Opening': 'Partie catalane',
  'Polish Opening': 'Début polonais',
  'Hungarian Opening': 'Début hongrois',
  'Center Game': 'Partie du centre',
  'Latvian Gambit': 'Gambit letton',
  'Semi-Tarrasch Defense': 'Défense semi-Tarrasch',
};
const KINDS = {
  Defense: 'défense',
  Variation: 'variante',
  Gambit: 'gambit',
  Attack: 'attaque',
  Opening: 'début',
  Game: 'partie',
  System: 'système',
  Line: 'ligne',
  Countergambit: 'contre-gambit',
  Counterattack: 'contre-attaque',
};
const WORDS = {
  Exchange: "d'échange",
  Advance: "d'avance",
  Classical: 'classique',
  Modern: 'moderne',
  Closed: 'fermée',
  Open: 'ouverte',
  Main: 'principale',
  Dragon: 'du dragon',
  Accelerated: 'accélérée',
  Fianchetto: 'du fianchetto',
  Normal: 'normale',
  Orthodox: 'orthodoxe',
  Symmetrical: 'symétrique',
  Czech: 'tchèque',
  Russian: 'russe',
  London: 'de Londres',
  English: 'anglaise',
  'Four Knights': 'des quatre cavaliers',
  'Two Knights': 'des deux cavaliers',
  'Three Knights': 'des trois cavaliers',
  'Accelerated Dragon': 'du dragon accéléré',
};

/** « Smith-Morra Gambit Accepted » → « gambit Smith-Morra accepté ». Un nom inconnu reste tel quel. */
function translatePart(part) {
  if (FAMILIES[part]) return FAMILIES[part];
  const [, name, kind, end] =
    part.match(
      /^(.+?) (Defense|Variation|Gambit|Attack|Opening|Game|System|Line|Countergambit|Counterattack)( Accepted| Declined)?$/,
    ) || [];
  if (!kind) return WORDS[part] ? `variante ${WORDS[part]}` : part;
  const suffix = { ' Accepted': ' accepté', ' Declined': ' refusé' }[end] || '';
  return `${KINDS[kind]} ${WORDS[name] || name}${suffix}`;
}

const capital = (text) => text[0].toUpperCase() + text.slice(1);
const translate = (name) => capital(name.split(/: |, /).map(translatePart).join(', '));

const names = {};
for (const file of 'abcde') {
  const [, ...rows] = readFileSync(`${process.argv[2]}/${file}.tsv`, 'utf8').trim().split('\n');
  for (const row of rows) {
    const [, name, pgn] = row.split('\t');
    const chess = new Chess();
    chess.loadPgn(pgn);
    names[bookKey(chess.fen())] = translate(name);
  }
}
const lines = Object.entries(names).map(([key, name]) => `${JSON.stringify(key)}:${JSON.stringify(name)}`);
writeFileSync(
  fileURLToPath(new URL('../data/noms-ouvertures.json', import.meta.url)),
  `{\n${lines.join(',\n')}\n}\n`,
);
console.log(`${lines.length} positions`);
