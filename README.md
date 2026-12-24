# Échecs, version 2

Appli web personnelle pour progresser aux échecs. Elle lit les parties publiques d'un joueur sur chess.com, les analyse avec Stockfish **dans le téléphone**, explique les erreurs en français ou en arabe, puis en tire des exercices, des ouvertures à apprendre et des conseils contre les adversaires les plus fréquents.

La branche `v2` porte cette version ; `main` garde la première, celle qui est en ligne. Les deux ne partagent ni données ni cache (voir « Vivre à côté de la première version » dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

En ligne (première version) : https://zakfunecap-pixel.github.io/echecs/ (sur iPhone : Safari, Partager, « Sur l'écran d'accueil »).

## Démarrer

Aucune compilation. Il faut Node 22 ou plus récent.

```sh
npm install          # seulement pour les tests et la mise en forme
npm start            # http://localhost:8080
npm test             # logique, une seconde
npm run test:e2e     # écrans, dans un vrai navigateur
```

La première fois, `npx playwright install chromium` installe le navigateur des tests.

## Mettre en ligne

```sh
npm test && npm run test:e2e
npm run release      # change le numéro de version des fichiers
git commit -am "…" && git push
```

GitHub Pages publie la branche `main` (accord du propriétaire nécessaire) en une à deux minutes. Les téléphones peuvent garder l'ancienne version une dizaine de minutes.

## S'y retrouver

| Je veux changer…                      | Fichier                                       |
| ------------------------------------- | --------------------------------------------- |
| le pseudo, la durée d'analyse         | `src/config.js`                               |
| une ouverture ou ses explications     | `src/chess/openings.js`                       |
| une leçon de tactique ou de stratégie | `src/chess/themes.js`                         |
| les phrases qui expliquent un coup    | `src/chess/lines.js`, `src/chess/analysis.js` |
| les conseils contre un adversaire     | `src/chess/scouting.js`                       |
| la traduction arabe                   | `src/i18n/ar.js`                              |
| les piques en darija                  | `src/fun.js`                                  |
| un écran                              | `src/views/`                                  |
| un mini-jeu                           | `src/games/`                                  |
| un personnage à affronter             | `src/chess/characters.js`                     |
| les couleurs, les boutons             | `themes/v2/theme.css`, puis `style.css`       |

L'organisation du code, les données et les règles à respecter sont dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Licences

- Problèmes (`data/problemes/`) et noms d'ouvertures (`data/noms-ouvertures.json`) : bases de Lichess, CC0
  (https://database.lichess.org, https://github.com/lichess-org/chess-openings)
- Stockfish.js 18 : GPLv3 (`vendor/stockfish/LICENSE.txt`, sources : https://github.com/nmrugg/stockfish.js)
- chess.js : BSD-2 (`vendor/chess.LICENSE.txt`)
- Police Nunito (`themes/v2/nunito.woff2`) : SIL Open Font License 1.1 (`themes/v2/nunito.LICENSE.txt`)
- Pièces de Cburnett (`vendor/pieces.svg`, reprises dans `themes/v2/hero.svg`) : CC BY-SA 3.0
