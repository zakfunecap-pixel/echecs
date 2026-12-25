# Architecture

## Principes

- **Pas de serveur.** Tout tourne dans le navigateur : lecture de chess.com, analyse, stockage.
- **Pas de compilation.** Des modules JavaScript standard, chargés tels quels.
- **Le code est en anglais, les commentaires et l'appli en français.**
- **Le dépôt est public.** Aucune partie réelle, aucun nom d'adversaire, aucune adresse. Les tests utilisent des parties inventées (`tests/games.js`).

## Dossiers

```
index.html            écrans et icônes
style.css             mise en page, sommaire en tête de fichier
themes/v2/            couleurs (clair, sombre, trois échiquiers), police, image d'accueil
src/
  app.js              point d'entrée : adresses, navigation, retour
  config.js           réglages
  state.js            état partagé et événements
  insights.js         bilan de l'utilisateur, gardé en mémoire
  background.js       analyse automatique en arrière-plan
  board.js            dessin de l'échiquier
  bar.js              barre des chances de gagner
  fun.js              piques en darija et sons, à couper d'un geste
  i18n.js             français ou arabe : t`…`, pourcentages, choix gardé
  i18n/ar.js          la traduction arabe, chargée seulement si besoin
  staticText.js       traduit les textes écrits dans index.html
  moveInput.js        jouer un coup en touchant l'échiquier ou en glissant une pièce
  skin.js             clair ou sombre, couleur de l'échiquier
  period.js, dom.js   filtre par date, petits outils d'affichage
  data/               chess.com, stockage, révisions
  chess/              règles, analyse, textes, contenu à apprendre (aucun affichage)
  games/              un fichier par mini-jeu
  views/              un fichier par écran
data/                 bilan précalculé et exercices
vendor/               Stockfish, chess.js, pièces
tools/                serveur local, mise en ligne, fabrication et contrôle du contenu
tests/                unit (logique) et e2e (écrans)
```

`chess/` ne touche jamais à la page. `views/` ne parle jamais directement à chess.com ni au moteur sans passer par les modules prévus.

## Français et arabe

- Le français est écrit dans le code : t`Tu as ${count} parties`. Le même texte, avec `{0}` pour la première valeur, sert de clé dans `src/i18n/ar.js`. Un texte venu d'une liste (ouvertures, leçons) passe par `tr()`. **Tout texte affiché passe par l'un des deux.**
- `node tools/i18n.mjs` liste ce qui n'est pas traduit, `--unused` ce qui ne sert plus. `tests/unit/i18n.test.js` échoue si l'un des deux n'est pas vide, `tests/e2e/arabic.test.js` si un écran arabe garde du français.
- `{0 مباريات}` accorde le nom avec le nombre (`COUNTED`). Les phrases qui décrivent un coup sont des noms d'action (« أخذ الحصان ») : pas de verbe à accorder avec la pièce.
- La langue se choisit au premier lancement ou dans les réglages (`views/language.js`), par appareil. En changer recharge la page. Le français reste la langue de départ.
- En arabe, la page est en `dir="rtl"`. Dans les styles, écrire `margin-inline-end`, `text-align: start`, jamais gauche ou droite. L'échiquier, la barre des chances, les courbes et les commandes de lecture restent de gauche à droite (fin de `style.css`).
- Les valeurs comparées dans le code (« mat », « Blitz », « ouverture ») restent en français : elles ne sont traduites qu'à l'affichage.

## Venir de la première version, ou y revenir

La deuxième a remplacé la première à la même adresse le 24 décembre 2026. La première reste entière dans la branche `v1`, et ses données restent sur chaque téléphone : pour y revenir, remettre ces fichiers dans `main` avec un numéro de version plus grand. La deuxième n'écrit jamais dans les données de la première :

- **Base** : `echecs2` (ou `echecs2-<pseudo>`). La première fois, `data/storage.js` y recopie les parties, analyses et progrès de la première, une seule fois, sans rien y changer. La clé `reprise` dit que c'est fait.
- **Petits réglages** (`data/local.js`) : clés `localStorage` préfixées par `v2.`. Tant qu'une clé manque, on lit celle de la première version.
- **Hors ligne** (`sw.js`) : toutes les réserves commencent par `v2-`. À la mise à jour, celles de la première sont effacées, sauf le moteur, repris sans être téléchargé une deuxième fois.

## Apparence

`style.css` porte la mise en page, `themes/v2/theme.css` les couleurs, la police et les boutons en relief. `src/skin.js` pose `data-look` (`clair`, `sombre`, `auto`) et `data-board` (`vert`, `bois`, `bleu`) sur `<html>` ; `index.html` les lit avant le premier affichage pour éviter un éclair blanc. Tout nouvel élément se règle avec les variables de couleur, pour marcher partout. Les pièces restent celles de `vendor/pieces.svg` (préférence de l'utilisateur).

**Les coups qui bougent.** `board.js` fait glisser la pièce : vite pour un coup que l'utilisateur vient de jouer, lentement (`slideTime`, réglé par « Vitesse des coups ») pour tous les autres. Un écran se redessine souvent pendant ce temps (avis du moteur, texte) : le glissement en cours reprend où il en était. `tests/e2e/slide.test.js` le vérifie.

**Le bas de l'écran.** Sur téléphone, les boutons d'un échiquier (`.dock`) sont fixés en bas, à la place des onglets : toujours sous le pouce, sans défiler. L'explication vient dans la page. Au-delà de 820 px, ils se rangent à droite de l'échiquier. Un élément fixé n'a pas d'`offsetParent` : pour savoir s'il est visible, utiliser `getClientRects().length`.

**Cinq onglets** : Accueil, Jouer, Problèmes, Apprendre, Parties. Les écrans voisins (Mini-jeux sous Problèmes, Progrès et Adversaires sous Parties) ont une barre en haut (`views/subnav.js`, `UNDER` dans `app.js`). Ce qui se choisit une fois est dans « Réglages » (`views/settings.js`).

## Le trajet d'une partie

1. `data/sync.js` demande le mois en cours à l'ouverture et à chaque retour dans l'appli.
2. `data/collection.js` lit chaque PGN (`parseGame`) et l'ajoute à `state.games`.
3. `background.js` analyse les plus récentes (`AHEAD`), puis ce qui manque au bilan, puis les parties des adversaires suivis.
4. `chess/engine.js` donne une évaluation par position. **Elles sont toujours du point de vue des blancs.** À l'ouverture d'une partie jamais vue, un premier avis rapide (`SKETCH`) s'affiche en une ou deux secondes, puis l'analyse complète (`ANALYSIS`) le corrige sans déplacer l'utilisateur. Seule la complète est enregistrée.
5. `chess/analysis.js` note chaque coup selon la baisse des chances de gain et explique les erreurs.
6. `chess/mistakes.js` range les grosses erreurs par type, `chess/stats.js` fait le bilan.

Notes d'un coup, en points de chances perdus : moins de 2 très bon, moins de 5 bon, moins de 10 imprécision, moins de 20 erreur, au-delà gaffe.

## Les écrans

L'adresse après `#` désigne l'écran (liste en tête de `src/app.js`). Les écrans de lecture sont des fonctions qui rendent du HTML dans `#page`. Tout élément portant `data-go="…"` mène à un écran.

Tout texte venu de l'extérieur (pseudos, ouvertures) passe par `esc()` avant d'entrer dans la page.

## Ce que l'appli recommande

- **Erreur n° 1** : type le plus fréquent dans les 200 dernières parties de blitz. Elle ne change que si un autre type la dépasse de 20 %.
- **Ouverture à renforcer** (`chess/repertoire.js`) : on compare les points marqués à ceux que l'écart Elo laissait attendre. Il faut 8 parties, et les petits nombres sont ramenés vers zéro. Une ouverture sue laisse la place à la suivante.
- **Tes failles** (`flawsCard`, `views/home.js` ; `data/skills.js`) : les types d'erreurs de l'utilisateur, le plus fréquent en premier, plus les menaces cachées. Chacun s'entraîne d'un appui. Un exercice réussi du premier coup, pour la première fois, rapporte un point à sa faille (`skill`, posé par `chess/session.js`) : une étoile à 5, 20 et 50. Les étoiles disent le travail fait ; la tendance écrite à côté vient des vraies parties.
- **Mon profil** (`chess/habits.js`) : chaque coup de l'utilisateur reçoit des traits (pièce, recul, phase…). Un trait est montré quand son taux de grosses erreurs dépasse la moyenne d'au moins 20 %, avec 12 erreurs ou plus et deux écarts types. C'est ce qui évite d'annoncer un défaut dû au hasard.
- **Ordinateur** (`chess/opponent.js`) : 20 niveaux. Le réglage de départ est un cran au-dessus du classement blitz, puis suit les résultats (+1 après une victoire, −1 après deux défaites de suite). Il reprend les débuts joués par les vrais adversaires. `node tools/measure-levels.mjs humains parties.json` compare ses fautes à celles de vrais joueurs, `duels 10 11` mesure l'écart entre deux niveaux. Aucun Elo n'est affiché : l'équivalence est une estimation.
- **Coups à l'écran** (`chess/words.js`, `board.js`) : pas de notation « Txd4 ». Un coup se dit (« tour prend d4 »), se montre par une flèche (rouge : joué, vert : meilleur, orange : réponse adverse, bleu : envisagé, violet : menace) ou par une petite pièce dans les listes. Les textes d'`openings.js` restent en notation : `readable()` les traduit.
- **Échiquier libre** (`chess/explore.js` pour la logique, `views/explorer.js` pour le dessin) : le même partout. Une seule ligne où se mélangent les coups de l'utilisateur, pour les deux camps et notés, et ceux de l'ordinateur. Les deux se passent la main à tout moment, toujours à partir de la position affichée : ⏯ (`playLine`) fait jouer à l'ordinateur ses couleurs, et jamais celle réglée sur « Moi » ; « Meilleur coup » (`playBest`) en joue un seul ; « Moi / L'ordi », un choix pour les Blancs et un pour les Noirs (`setComputer`), décide seulement de qui joue chaque couleur. Avec les deux sur « L'ordi », la partie se déroule seule jusqu'à pause, et jouer un coup reprend sa couleur. Avec les deux sur « Moi », ⏯ ne joue rien et le dit. Une démonstration (`demonstrate`, « Voir le bon coup », une variante) met les deux couleurs sur « L'ordi » : ce qui est affiché est toujours ce qui se passe. Une ligne quittée pour une autre est gardée dans `tries` : « Compare les essais » montre ce que chacun donne, un appui y ramène. Le bouton vert de retour (« Revenir jouer », « Revenir à l'exercice ») ferme l'essai, et le « ‹ » du haut aussi (`leaveTrial`) ; sur une variante connue, il y revient là où elle a été quittée, puis devient « Au début » (`goHome`). Les boutons (`drawTools`) sont les mêmes partout, et les textes viennent après eux, le dernier coup en premier. Toucher une de ses pièces rend toujours la main : la suite s'arrête, et si c'était à l'ordinateur, il joue d'abord son coup (`takeHand`, `own` dans `moveInput.js`). Un coup faible reste à l'écran le temps de voir sa flèche rouge et la verte (`ARROWS_DELAY`). Dans une leçon ou une ouverture, c'est l'échiquier de la page (`lineViewer`, `views/learn.js`). Dans un exercice, un problème ou une partie contre l'ordinateur, il s'ouvre par-dessus (`createOverlay`). `#libre` est un échiquier libre à part (`views/free.js`), avec l'avis du moteur ou à deux sans aide. Deux exceptions voulues : tant qu'un exercice attend sa réponse, et la série éclair.
- **Partie contre l'ordinateur laissée en cours** (`setAside`, `views/play.js`) : en commencer une autre ne l'efface pas, elle attend de côté (clé `jeuDeCote`), une seule à la fois.
- **Reprendre où l'on s'est arrêté** (`data/savedSession.js`, `data/problemRecord.js`) : une séance quittée reprend au premier exercice à faire (30 jours, la séance du jour le jour même). Un problème sans réponse revient, un problème déjà vu ne revient que dans « à refaire ». La série éclair évite les positions déjà vues.
- **Barre des chances** (`bar.js`, `.chances`) : au-dessus de chaque échiquier où l'on suit des coups, sauf la série éclair (contre la montre, sans moteur). Blancs à gauche, Noirs à droite, quel que soit le camp de l'utilisateur. L'écran d'une partie donne ses avis déjà calculés ; ailleurs, la barre interroge le moteur, une position à la fois.
- **Autour de l'échiquier** (`views/seats.js`) : pour chaque joueur, nom, classement, pièces prises, avance et temps restant. Contre l'ordinateur, la pendule (3, 5 ou 10 minutes, ou aucune) est dans `views/play.js` : reprendre un coup rend le temps, et les temps sont gardés dans la partie enregistrée (`%clk`). Le dernier coup noté porte un petit signe sur sa case (`badge` dans `chess/words.js`).
- **Glisser une pièce** (`moveInput.js`) : mêmes règles que les deux appuis, qui marchent toujours. Sous le doigt, la pièce grossit ; la lâcher ailleurs la repose.
- **Ambiance** (`fun.js`) : les écrans appellent `react('blunder')`, `react('win')`, etc. Le module affiche une réplique (`LINES`, en lettres latines ou arabes selon la langue, avec traduction) et joue un son fabriqué sur place (`SOUNDS`). Le bouton en haut à droite coupe ou remet tout ; piques et sons se règlent séparément dans les réglages. Activé d'office pour le propriétaire et en arabe, coupé pour les autres joueurs, réglable dès le premier lancement. On s'y moque du coup et du joueur, jamais de la famille, de l'origine ou de la religion. Sans réglage actif, rien ne change dans l'appli.
- **Fautes contre l'ordinateur** (`trainingErrors`, `chess/stats.js`) : analysées en arrière-plan comme les autres, elles deviennent des exercices, mais ne comptent pas dans le bilan.
- **Exercices faits** (`data/progress.js`, `pickFresh`) : un exercice réussi n'est plus proposé, un exercice raté revient dans une autre séance. Les variantes d'ouverture, elles, se révisent (`sortForPractice`).
- **« Et son coup ? »** (`chess/rival.js`) : valeur du coup adverse, comment en profiter, autres coups possibles. Les coups des variantes sont notés d'avance dans `data/repliques.json` : relancer `node tools/rate-replies.mjs` quand une variante change.
- **Le coup d'avant** : chaque exercice de tactique commence par le coup adverse. Les problèmes de Lichess en ont un ; pour `data/exercices.json`, `node tools/add-last-moves.mjs` l'invente.
- **Se déplacer dans les coups** (`steps.js`, `drawSteps`, `initSteps`, `stepTo`) : ⏮ ◀ ⏯ ▶ ⏭ sous chaque échiquier (`.movebar`), toujours au même endroit. Ils ne comptent ni erreur ni indice. Garder le doigt sur ◀ ou ▶ fait défiler (`initStepGestures`). ⏯ déroule les coups tout seul (`startAutoplay`), toujours vers l'avant : au bout d'une partie, il ouvre l'échiquier libre, les deux couleurs sur « L'ordi », et le moteur continue ; il ne remonte jamais de lui-même. Il va au rythme `PACE` de `config.js` ou plus lentement s'il y a un texte à lire, et s'arrête dès qu'on touche l'échiquier ou un bouton. L'essai de coups d'une partie a sa propre lecture (`chess/explore.js`). Dans un exercice terminé, ▶ continue avec la suite du moteur. Dans une partie, « ‹ Erreur » et « Erreur › » sautent d'une faute à l'autre depuis les deux modes (`views/game.js`, `place`, `errorAt`).
- **Derniers coups rejoués** (`views/practice.js`, `playLead`) : avant de répondre, on voit les deux coups qui mènent à la position, si elle vient d'une partie ou d'une ouverture.
- **Séance du jour** (`chess/session.js`) : d'abord les fautes de l'utilisateur, puis ses coups à juger, deux menaces cachées, les positions de ses adversaires, ses ouvertures, et deux tactiques.
- **Gagner mes parties gagnées** (`chess/conversion.js`) : une partie compte quand l'utilisateur a eu au moins une pièce de plus pendant deux coups de suite. Le matériel suffit pour les repérer. Au moment de rejouer, le moteur choisit une position avec au moins 75 % de chances.
- **Coup sûr ou gaffe** (`chess/session.js`, `views/practice.js`) : de vrais coups de l'utilisateur, moitié grosses erreurs, moitié coups sans erreur connue. Le moteur tranche : moins de 5 points de chances perdus, le coup est sûr ; plus de 15, c'est une gaffe ; entre les deux, les deux réponses sont acceptées.
- **Menaces cachées** (`chess/dangers.js` pour la logique, `radar.js` pour l'affichage) : ce que l'adversaire prépare contre l'utilisateur, lu sur l'échiquier sans moteur (environ 1 ms). Chaque mat ou attaque est vérifié en jouant les coups. Flèches violettes et phrase sous l'échiquier (`radarOf`, `radarHtml`) quand c'est à lui de jouer. S'il y a déjà d'autres flèches, elles attendent un appui sur la phrase. Contre l'ordinateur, l'alerte prévient sans rien montrer (`nudgeHtml`) ; la dévoiler compte comme une aide. Exceptions voulues : un exercice qui attend sa réponse, les problèmes, la série éclair, et l'échiquier « à deux, sans aide ». `seance-menaces` en fait des exercices : toucher la pièce qui menace (mode `spot` de `views/practice.js`), puis jouer. Réglé sur 6 500 positions de vraies parties : une alerte sur cinq positions environ, dont trois sur quatre pour une pièce attaquée.
- **Pourquoi ce coup ?** (`chess/why.js`) : danger, coup, suite, résultat, puis ce que coûte le coup essayé. Le danger vient du moteur, à qui l'on fait passer le tour. Aucune raison n'est affichée sans suite ou calcul derrière.
- **Apprendre** (`views/learn.js`) : un menu et une page par rubrique (`SECTIONS`), reliées par une barre en haut.
- **Problèmes** (`views/problems.js`, `chess/problems.js`, `data/problemRecord.js`) : base de Lichess, rangée par
  tranche de 100 points en paquets de 1000 chargés à la demande. Score de type Elo, rapide au début ; un indice
  annule le gain ; un raté va dans « à refaire », sans effet sur le score. En mélange, la moitié des problèmes
  vise le type d'erreur le plus fréquent. Pour refaire les fichiers : `tools/select-problems.mjs`.
  Les 32 thèmes rares (mats célèbres, attraction, finales…) ont chacun leur paquet, dans `data/problemes/theme/` :
  `tools/select-themes.mjs`. Le fichier de Lichess est un zst en plusieurs morceaux : le décompresseur de Node n'en
  lit que le premier.
- **Noms d'ouvertures** (`chess/book.js`) : affichés coup par coup dans une partie. `tools/select-openings.mjs`.
- **Série éclair** (`views/rush.js`) : premiers coups de problèmes de plus en plus durs, tirés de la même base
  (à défaut, des exercices à solution unique), donc vérifiés sans moteur.
- **Mon temps** (`chess/clock.js`) : les pendules sont lues dans le PGN. Une erreur est « trop vite » quand le coup a pris moins de 4 secondes alors qu'il restait plus d'un quart du temps.
- **Finales et exercices contre l'ordinateur** (`views/play.js`) : l'objectif est `win` ou `draw`. Avec `hold`, la nulle est accordée si la position tient ce nombre de coups et que le moteur la juge encore défendable.
- **Programme du jour** (`views/home.js`, `missions`) : la séance (dix exercices), cinq problèmes, un jeu ou une partie. `data/activity.js` compte par sorte.
- **Niveau et trophées** (`data/level.js`, `data/trophies.js`) : chaque chose faite rapporte des points, jamais retirés. Les seize trophées se déduisent des records déjà gardés : rien de plus n'est enregistré.
- **Personnages** (`chess/characters.js`) : un niveau de l'ordinateur et un goût (`tasteOf`, `chess/opponent.js`) : gourmand, attaquant, prudent, piégeur. Le goût ne pèse que quelques points de chances : il départage des coups voisins, il ne fait pas jouer une grosse faute.
- **Sortes de parties** (`RULES`, même fichier) : normale, sans sa dame, mélangée, guerre des pions. Une règle donne une position de départ ; seule la guerre des pions change la fin (`views/play.js`).
- **Mini-jeux** (`views/arcade.js`, `src/games/`) : un jeu est un objet `{ id, name, rule, start(ctx) }` ; `ctx` donne l'échiquier, la pendule, les boutons, le score et la fin. Pour en ajouter un : écrire son fichier, puis l'ajouter à `GAMES`. « Pièces en prise » et « Qui est mieux ? » se servent des parties de l'utilisateur, à défaut de positions de Lichess.
- **Parties de légende** (`games/legendGames.js`) : onze parties célèbres. Un test rejoue chaque coup.
- **Parcours et problème du jour** (`views/problems.js`) : 36 étapes de six problèmes, de plus en plus dures ; celles sous le score de l'utilisateur sont ouvertes d'office. Le problème du jour est choisi par la date, sans serveur.
- **Me défendre** (`chess/defence.js`) : on regroupe les positions d'ouverture qui reviennent dans les 400 dernières parties. Celles qui coûtent le plus de points passent devant, une seule par branche. Les parties des adversaires suivis contre d'autres joueurs comptent aussi, tant que le camp de l'utilisateur y joue comme lui.
- **Continuer la partie** : un exercice, un problème ou une position ratée en série éclair, une fois fini, se continue contre l'ordinateur sur l'échiquier libre (`continueIn`, `views/explorer.js`). Le coup conseillé est joué d'abord. Le résultat est déjà gardé et ne change plus ; « Exercice suivant » reste sous l'échiquier.
- **Voir la suite** : après une variante, un exemple ou un exercice, l'échiquier libre déroule les meilleurs coups. Les suites des variantes sont calculées d'avance dans `data/suites.json` (`chess/suites.js`) ; au-delà, le moteur du téléphone cherche à la demande.
- **Révisions** (`data/progress.js`) : 1, 3, 7, 16 puis 35 jours. C'est su après trois réussites espacées.
- **Plan contre un adversaire** (`chess/scouting.js`) : chaque phrase demande au moins 5 cas et cite le nombre de parties.

## Données sur l'appareil

IndexedDB, base `echecs2`. Les clés sont listées en tête de `src/data/storage.js`. **Ne pas les renommer** : elles contiennent l'historique et les analyses déjà enregistrés. Supprimer l'appli de l'écran d'accueil peut effacer ces données.

On ne garde que l'utile (`data/compact.js`) : analyses sous forme courte, PGN sans les en-têtes inutiles. Peu après l'ouverture, les parties d'adversaires qui ne servent plus et les vieilles séances sont effacées. Les parties de l'utilisateur ne le sont jamais.

`data/decembre-2026.json` évite de refaire l'analyse de décembre sur le téléphone : types d'erreurs et numéros de coups, rangés par empreinte de partie, sans nom ni coup.

## Règles de chess.com

L'API publique est gratuite mais limitée. Une lecture trop rapide a déjà provoqué un refus (403, « Archive crawl was too heavy »).

- Une seule requête à la fois, jamais en parallèle.
- Un mois terminé n'est lu qu'une fois. Le mois en cours, au plus une fois par minute.
- L'historique et les adversaires suivis (4 au plus, deux fois par jour) se chargent à une requête toutes les 30 secondes, après les parties de l'utilisateur.
- Au premier 403 ou 429, tout s'arrête pendant 6 heures. **Ne pas contourner cette pause.**
- chess.com publie une partie terminée avec un délai variable : sa documentation annonce « at most once every 12 hours ». D'où « Partie tout juste finie ? Colle-la ici » sous l'heure de la dernière vérification. iOS n'a pas de `share_target`, et Safari ne partage pas ses données avec l'appli installée : un bouton Partager direct ou un lien depuis un raccourci ne peuvent donc pas remplacer le presse-papiers.

- Mesuré le 23/12/2026 : une partie est arrivée 14 minutes après sa fin, avec des essais à 1, 3, 7 puis 15 minutes. L'appli essaie désormais chaque minute pendant dix minutes, puis toutes les deux minutes, puis toutes les cinq tant que l'écran reste allumé (`SYNC.retryMinutes`), et affiche le délai constaté. Sans réseau, souvent au réveil du téléphone, elle réessaie au bout de 10 secondes.

## Plusieurs joueurs

- `data/player.js` garde le pseudo dans `localStorage`. Au premier lancement, l'appli le demande et le vérifie sur chess.com (`findPlayer`). Changer de joueur recharge la page.
- Une base IndexedDB par joueur (`echecs2-<pseudo>`). Celle du propriétaire (`OWNER` dans `config.js`) s'appelle `echecs2`. Un appareil qui la contient déjà, sans pseudo enregistré, est celui du propriétaire.
- `data/decembre-2026.json` ne sert qu'au propriétaire. Chez les autres, l'analyse se fait entièrement sur l'appareil.
- `chess/pace.js` : le bilan porte sur le blitz, ou sur la cadence la plus jouée s'il y a moins de 30 parties de blitz.
- Dans Safari et dans l'appli installée, les données sont séparées : le pseudo est à entrer dans l'appli installée.

## Mise en cache

Les navigateurs gardent les fichiers. `npm run release` donne un nouveau `?v=` à tous les modules, dans l'`importmap` de `index.html`. Sans cela, un téléphone peut mélanger anciens et nouveaux fichiers. **À refaire à chaque ajout de module.** La même commande écrit la version et la liste des fichiers dans `sw.js`.

## Hors ligne

- `sw.js` garde l'appli de la version en cours (réserve `v2-appli-<version>`) et la sert d'abord depuis l'appareil. Seule la page vient du réseau quand il répond en moins de 3 secondes : une nouvelle version arrive donc à l'ouverture suivante.
- `data/offline.js` remplit deux réserves gardées d'une version à l'autre : le moteur (7 Mo) et environ 34 000 problèmes (un paquet par tranche, cinq pour les quatre tranches les plus proches du score, plus les 32 paquets de thèmes, 4 Mo). **Changer leur nom, dans `sw.js` et `config.js`, si ces fichiers changent.**
- Une réserve incomplète est reprise à chaque ouverture. Les réglages disent où on en est, et l'accueil signale une nouvelle version déjà téléchargée.
- iOS : la règle des 7 jours sans usage ne vise pas les applis de l'écran d'accueil (webkit.org/blog/10218), mais le système peut effacer des données s'il manque de place. `navigator.storage.persist()` demande à l'éviter.
- Les parties chess.com restent en ligne seulement. Le retour du réseau relance la recherche.

## Contenu

- `npm run check:openings` et `npm run check:lessons` font relire les coups conseillés par Stockfish.
- `node tools/make-puzzles.mjs 600 /tmp/a.json 1` fabrique des exercices pendant 600 secondes, puis `node tools/select-puzzles.mjs /tmp/a.json` les réunit. Les positions viennent de parties inventées par le moteur. Ajouter `rares` à la fin de la première commande pour ne chercher que les fourchettes, clouages, enfilades et découvertes, bien moins fréquents.
- `node tools/make-suites.mjs` recalcule les suites manquantes. À lancer après avoir changé une variante : un test le rappelle.

## Limites connues

- Les textes expliquent ce qui est vérifiable (prise, menace, protection). Un coup purement stratégique reçoit une phrase simple.
- L'analyse s'arrête quand l'appli n'est plus à l'écran : iOS ne permet pas de continuer.
- Les niveaux de l'ordinateur n'ont pas d'Elo mesuré.
- L'arabe et la darija ont été écrits par une IA et attendent la relecture d'un arabophone.
