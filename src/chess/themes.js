// Leçons de tactique et de stratégie, pensées pour un joueur de 800 à 1200 Elo.
//
//   group      type d'erreur que la leçon corrige (voir GROUP_NAME dans mistakes.js)
//   goal       en une phrase
//   method     quoi regarder pendant une partie
//   puzzles    thèmes d'exercices (data/exercices.json, fabriqués par tools/make-puzzles.mjs)
//   demo       { fen, moves } exemple commenté, même format que openings.js
//   play       { fen, side, goal } position à jouer contre l'ordinateur
//
// `npm run check:lessons` vérifie chaque exemple avec Stockfish.
import { t } from '../i18n.js';

export const LESSONS = {
  // ---------- Tactique ----------
  'pieces-en-danger': {
    name: t`Sauver ses pièces attaquées`,
    group: 'pieces',
    goal: t`Remarquer à temps qu'une pièce est attaquée, et choisir la meilleure façon de la sauver.`,
    method: [
      t`Après chaque coup adverse, demande-toi : qu'est-ce que ce coup attaque, et qu'est-ce qu'il ne défend plus ?`,
      t`Compte les attaquants et les défenseurs de la pièce. Une pièce attaquée par une pièce moins chère est en danger même si elle est défendue.`,
      t`Cherche dans cet ordre : une contre-attaque plus forte, une fuite avec menace, une protection, puis une simple fuite.`,
    ],
    puzzles: ['piece-en-danger'],
  },
  'pieces-gratuites': {
    name: t`Prendre ce qui est gratuit`,
    group: 'occasion',
    goal: t`Voir les pièces que ton adversaire laisse sans défense avant de suivre ton propre plan.`,
    method: [
      t`Avant chaque coup, regarde les prises possibles, même celles qui ont l’air absurdes.`,
      t`Repère les pièces adverses que rien ne protège : ce sont tes cibles pour tout le reste de la partie.`,
      t`Avant de prendre, vérifie une seule chose : que se passe-t-il si ton adversaire donne échec juste après ?`,
    ],
    puzzles: ['piece-gratuite'],
  },
  fourchette: {
    name: t`La double attaque`,
    group: 'tactique',
    goal: t`Attaquer deux cibles d'un seul coup : ton adversaire ne peut en sauver qu'une.`,
    method: [
      t`Cherche deux cibles : le roi, la dame, ou des pièces sans défense.`,
      t`Pour le cavalier, regarde les cases d'où il attaque les deux. Des cibles sur la même couleur de case sont un bon signe.`,
      t`Les doubles attaques les plus fortes commencent par un échec : l'adversaire n'a pas le choix.`,
      t`En défense : ne laisse pas ton roi et ta dame sur deux cases accessibles au même cavalier.`,
    ],
    puzzles: ['fourchette'],
  },
  clouage: {
    name: t`Le clouage et l’enfilade`,
    group: 'tactique',
    goal: t`Exploiter deux pièces placées sur la même ligne ou la même diagonale.`,
    method: [
      t`Clouage : la pièce de devant ne peut plus bouger, car elle protège une pièce plus importante. Attaque-la une deuxième fois, avec un pion si possible.`,
      t`Enfilade : la pièce importante est devant. Elle doit partir, et tu prends celle de derrière.`,
      t`Une pièce clouée ne défend plus vraiment : ce qu'elle semble protéger est souvent à prendre.`,
      t`En défense : évite d'aligner ton roi et ta dame face à une tour, un fou ou une dame.`,
    ],
    puzzles: ['clouage', 'enfilade'],
  },
  decouverte: {
    name: t`L'attaque à la découverte`,
    group: 'tactique',
    goal: t`Bouger une pièce pour libérer l'attaque de celle qui est derrière.`,
    method: [
      t`Repère tes tours, tes fous et ta dame qui visent une cible à travers une de tes propres pièces.`,
      t`La pièce qui bouge est libre de faire des dégâts : échec, prise, menace sur la dame.`,
      t`La découverte avec échec est la plus forte : l'autre pièce peut prendre presque n'importe quoi.`,
      t`En défense : méfie-toi quand ta dame ou ton roi est en face d'une tour, même s'il y a une pièce entre les deux.`,
    ],
    puzzles: ['decouverte'],
  },
  'mater-vite': {
    name: t`Mater en un ou deux coups`,
    group: 'occasion',
    goal: t`Terminer la partie dès que le mat existe, au lieu de gagner du matériel.`,
    method: [
      t`Regarde toujours tous les échecs possibles avant de jouer autre chose.`,
      t`Compte les cases de fuite du roi. À zéro ou une case, cherche le mat sérieusement.`,
      t`Pour un mat en deux, cherche le coup qui enlève la dernière case de fuite, ou un échec qui force le roi.`,
    ],
    puzzles: ['mat-en-1', 'mat-en-2'],
  },
  couloir: {
    name: t`Le mat du couloir`,
    group: 'mat',
    goal: t`Punir un roi enfermé derrière ses pions, et ne jamais subir ce mat.`,
    method: [
      t`Si les trois pions devant le roi n’ont pas bougé, une tour ou une dame sur la dernière rangée fait mat.`,
      t`Cherche à éloigner ou à échanger la pièce qui garde cette rangée.`,
      t`En défense : donne une case de fuite à ton roi avec h3 ou h6 quand tu as un temps libre, surtout avant d'envoyer tes tours attaquer.`,
    ],
    puzzles: ['mat-couloir'],
  },
  'parer-mat': {
    name: t`Parer une menace de mat`,
    group: 'mat',
    goal: t`Voir la menace un coup avant, et trouver la défense qui ne coûte rien.`,
    method: [
      t`Quand la dame adverse s’approche de ton roi, demande-toi : si je ne fais rien, y a-t-il mat ?`,
      t`Trois défenses : bloquer la ligne, protéger la case du mat, ou donner de l’air au roi.`,
      t`Préfère la défense qui attaque quelque chose en même temps.`,
      t`Un cavalier en f3 ou f6 garde h2 ou h7 : ne l'éloigne pas sans raison.`,
    ],
    puzzles: ['parer-mat'],
  },

  // ---------- Stratégie ----------
  'avant-chaque-coup': {
    name: t`La méthode avant chaque coup`,
    group: 'pieces',
    isStrategy: true,
    goal: t`Une routine de quelques secondes qui évite la plupart des gaffes.`,
    method: [
      t`Regarde le coup que ton adversaire vient de jouer. Qu'est-ce qu'il attaque maintenant ? Qu'est-ce qu'il ne défend plus ?`,
      t`Cherche dans cet ordre : tes échecs, tes prises, tes menaces.`,
      t`Choisis un coup, mais ne le joue pas encore.`,
      t`Imagine-le sur l’échiquier, et refais la même recherche pour ton adversaire : ses échecs, ses prises, ses menaces.`,
      t`Si rien ne te gêne, joue. Dans une position calme, tout cela prend trois secondes.`,
    ],
    puzzles: ['piece-en-danger', 'piece-gratuite'],
  },
  'echanger-devant': {
    name: t`Échanger quand tu as l'avantage`,
    group: 'occasion',
    isStrategy: true,
    goal: t`Transformer une pièce de plus en victoire, sans prendre de risque.`,
    method: [
      t`Avec une pièce de plus, échange les pièces, pas les pions. Moins il reste de pièces, plus ton avantage pèse.`,
      t`Propose surtout l'échange des dames : sans dame, ton adversaire n'a presque plus d'attaque.`,
      t`Avant de chercher un gain de plus, enlève les menaces adverses.`,
      t`Quand tu es en retard de matériel, fais l'inverse : garde les pièces et complique le jeu.`,
    ],
    play: {
      fen: '3r2k1/pp3ppp/2n2q2/8/8/2N1BQ2/PP3PPP/3R2K1 w - - 0 1',
      side: 'w',
      goal: t`Tu as un fou de plus. Échange les pièces et gagne.`,
    },
  },
  'attaque-roque': {
    name: t`Attaquer un roi roqué : le sacrifice en h7`,
    group: 'tactique',
    isStrategy: true,
    goal: t`Reconnaître le moment où ton fou peut se donner en h7 pour ouvrir le roi.`,
    method: [
      t`Il faut trois choses : un fou qui vise h7, un cavalier qui peut aller en g5, et une dame qui peut aller en h5.`,
      t`Vérifie que le cavalier noir n'est plus en f6 : c'est lui qui défend h7.`,
      t`Ton pion en e5 aide beaucoup : il chasse ce cavalier et prend des cases au roi.`,
      t`Si une des trois conditions manque, prépare-la d'abord.`,
    ],
    demo: {
      fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 1 7',
      moves:
        "Bxh7+ {Le fou se donne pour sortir le roi de son abri.} Kxh7 Ng5+ {Le cavalier arrive avec échec : la dame peut suivre.} Kg8 Qh5 {Mat menacé en h7. Le cavalier noir n'est plus là pour défendre.} Re8 Qxf7+ {Tu prends avec échec et tu gardes l'attaque.} Kh8 Qh5+ {La dame revient avec échec.} Kg8 Qh7+ {Le roi est poussé vers le centre.} Kf8 Qh8+ {Encore un échec.} Ke7 Qxg7# {Le roi n'a plus de case : mat.}",
    },
    play: {
      fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 1 7',
      side: 'w',
      goal: t`Sacrifie en h7 et mène l’attaque jusqu’au bout.`,
    },
  },
  'tour-septieme': {
    name: t`Les tours : colonne ouverte et septième rangée`,
    group: 'position',
    isStrategy: true,
    goal: t`Donner du travail à tes tours : c'est souvent le meilleur plan quand tu ne sais pas quoi jouer.`,
    method: [
      t`Dès qu’une colonne n’a plus de pion, mets-y une tour avant ton adversaire.`,
      t`Entre ensuite sur la septième rangée : la tour attaque les pions et enferme le roi.`,
      t`Avec deux tours, place-les l’une derrière l’autre sur la même colonne.`,
      t`Une tour active vaut souvent mieux qu'un pion.`,
    ],
    demo: {
      fen: 'r5k1/pp3ppp/8/8/8/8/PP3PPP/2R3K1 w - - 0 1',
      moves:
        "Rc7 {La tour entre sur la septième rangée et attaque b7.} b5 Kf1 {Le roi s'approche du centre : en finale, c'est une pièce forte.} a5 Rb7 {La tour attaque le pion par le côté.}",
    },
    play: {
      fen: 'r5k1/pp3ppp/8/8/8/8/PP3PPP/2R3K1 w - - 0 1',
      side: 'w',
      goal: t`Prends la septième rangée et essaie de gagner un pion.`,
      target: 'draw',
    },
  },
  'pion-isole': {
    name: t`Jouer contre un pion isolé`,
    group: 'position',
    isStrategy: true,
    goal: t`Attaquer un pion qu'aucun autre pion ne peut défendre.`,
    method: [
      t`Bloque-le : place une pièce juste devant, un cavalier de préférence.`,
      t`Attaque-le ensuite avec tes tours et ta dame sur la même colonne.`,
      t`Échange les pièces légères : le pion devient une vraie faiblesse en finale.`,
      t`Si c’est toi qui as le pion isolé, garde les pièces et attaque avant la finale.`,
    ],
    play: {
      fen: '3r2k1/pp3ppp/4pn2/8/3P4/5N2/PP3PPP/3R2K1 b - - 0 1',
      side: 'b',
      goal: t`Bloque le pion d4, attaque-le et essaie de le gagner.`,
      target: 'draw',
    },
  },
  // ---------- Finales ----------
  'mat-dame': {
    name: t`Mater avec la dame`,
    group: 'occasion',
    isEndgame: true,
    goal: t`Mater avec le roi et la dame, sans tomber dans le pat.`,
    method: [
      t`Place ta dame à un saut de cavalier du roi adverse : il n'a plus que quelques cases.`,
      t`Quand il bouge, copie son déplacement avec ta dame. Il finit au bord de l'échiquier.`,
      t`Au bord, arrête la dame et laisse-lui deux cases. Fais venir ton roi.`,
      t`Avant chaque coup, vérifie qu'il lui reste une case : sinon, c'est pat et la partie est nulle.`,
    ],
    play: { fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', side: 'w', goal: t`Mate avec la dame, sans pat.` },
  },
  'deux-tours': {
    name: t`Mater avec deux tours : l'escalier`,
    group: 'occasion',
    isEndgame: true,
    goal: t`Pousser le roi au bord, rangée par rangée.`,
    method: [
      t`Une tour coupe une rangée, la suivante donne échec sur la rangée voisine. Puis on alterne.`,
      t`Si le roi s'approche d'une tour, déplace-la à l'autre bout de sa rangée.`,
      t`Tu n'as pas besoin de ton roi.`,
    ],
    play: { fen: '8/8/8/4k3/8/8/8/R3K2R w - - 0 1', side: 'w', goal: t`Mate avec les deux tours.` },
  },
  'mat-tour': {
    name: t`Mater avec une tour`,
    group: 'occasion',
    isEndgame: true,
    goal: t`Mater avec le roi et une seule tour. Plus long, mais toujours gagné.`,
    method: [
      t`La tour enferme le roi adverse dans un rectangle. À chaque fois que possible, réduis ce rectangle.`,
      t`Ton roi avance pour protéger la tour et gagner du terrain.`,
      t`Quand les deux rois se font face avec une case entre eux, un échec de la tour le fait reculer.`,
      t`Si tu n'as rien de mieux, joue un coup d'attente avec la tour, le long de sa ligne.`,
    ],
    play: {
      fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1',
      side: 'w',
      goal: t`Mate avec la tour en moins de 50 coups.`,
    },
  },
  'regle-carre': {
    name: t`La règle du carré`,
    group: 'position',
    isEndgame: true,
    goal: t`Savoir d'un coup d'œil si un roi rattrape un pion.`,
    method: [
      t`Trace un carré dont un côté va du pion jusqu'à sa case de promotion.`,
      t`Si le roi adverse peut entrer dans ce carré à son tour, il rattrape le pion. Sinon, le pion passe.`,
      t`Attention : depuis sa case de départ, un pion avance de deux cases. Compte à partir de la case suivante.`,
    ],
    play: {
      fen: '8/8/8/P6k/8/8/8/K7 w - - 0 1',
      side: 'w',
      goal: t`Le pion passe-t-il ? Promeus-le, puis mate.`,
    },
  },
  opposition: {
    name: t`Roi et pion : l’opposition`,
    group: 'position',
    isEndgame: true,
    goal: t`Gagner avec un seul pion de plus, là où beaucoup de parties se jouent.`,
    method: [
      t`Le roi passe devant le pion, pas derrière.`,
      t`Deux rois face à face avec une case entre eux : celui qui n'a pas le trait a l'opposition, et l'autre doit céder.`,
      t`Avec ton roi sur la sixième rangée devant ton pion, c'est gagné quel que soit le trait (sauf avec un pion au bord).`,
      t`En défense, garde ton roi juste devant le pion et reprends l'opposition.`,
    ],
    demo: {
      fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1',
      moves:
        "Ke6 {Le roi prend la sixième rangée, devant son pion, avec l'opposition.} Kd8 Kf7 {Le roi contrôle la case de promotion.} Kd7 e5 {Maintenant le pion avance sous la protection du roi.} Kd8 e6 {Rien ne l'arrête.} Kc7 e7 {Le pion sera dame au prochain coup.}",
    },
    play: {
      fen: '4k3/8/8/8/4K3/4P3/8/8 w - - 0 1',
      side: 'w',
      goal: t`Fais passer ton roi devant le pion, puis promeus-le.`,
    },
  },
  'roi-devant-pion': {
    name: t`Sauver la nulle contre un pion`,
    group: 'position',
    isEndgame: true,
    goal: t`Tenir une finale perdue en apparence, avec ton roi seul.`,
    method: [
      t`Reste devant le pion, sur la même colonne.`,
      t`Quand tu dois reculer, recule tout droit. Un pas de côté perd.`,
      t`Quand le roi adverse avance à côté de son pion, mets-toi juste en face de lui : c'est l'opposition.`,
      t`À la fin, soit tu prends le pion, soit tu es pat.`,
    ],
    play: {
      fen: '8/8/8/4k3/4P3/4K3/8/8 b - - 0 1',
      side: 'b',
      goal: t`Tiens la nulle pendant 15 coups.`,
      hold: 15,
    },
  },
  'pion-eloigne': {
    name: t`Le pion passé éloigné`,
    group: 'position',
    isEndgame: true,
    goal: t`Se servir d'un pion pour attirer le roi adverse loin des autres.`,
    method: [
      t`Un pion passé loin des autres oblige le roi adverse à partir le chercher.`,
      t`Pendant ce temps, ton roi va manger ses pions de l’autre côté.`,
      t`Avance d’abord ton roi au centre. Pousse le pion au moment où l’autre roi doit choisir.`,
    ],
    play: {
      fen: '8/5ppp/3k4/8/P7/3K4/5PPP/8 w - - 0 1',
      side: 'w',
      goal: t`Utilise ton pion a pour gagner les pions de l’aile roi.`,
    },
  },
  'dame-pion': {
    name: t`Dame contre pion presque promu`,
    group: 'occasion',
    isEndgame: true,
    goal: t`Arrêter un pion à une case de la promotion, puis gagner.`,
    method: [
      t`Approche ta dame avec des échecs et des clouages.`,
      t`Quand le roi adverse est obligé de se mettre devant son pion, avance ton propre roi d'une case.`,
      t`Recommence jusqu’à prendre le pion ou mater.`,
      t`Exception : avec un pion a, c, f ou h, l’adversaire peut souvent annuler si ton roi est loin.`,
    ],
    play: {
      fen: '8/8/8/8/8/1K6/3pk3/7Q w - - 0 1',
      side: 'w',
      goal: t`Empêche la promotion et gagne.`,
    },
  },
  'piece-plus': {
    name: t`Gagner avec une pièce de plus`,
    group: 'occasion',
    isEndgame: true,
    goal: t`Transformer un cavalier de plus en victoire, avec des pions des deux côtés.`,
    method: [
      t`Commence par ton roi : amène-le au centre.`,
      t`Attaque un pion avec ta pièce et ton roi en même temps : il ne pourra pas être défendu assez.`,
      t`Crée un pion passé, puis pousse-le avec ton roi à côté.`,
      t`Évite d'échanger tous les pions : seul, ton cavalier ne peut pas mater.`,
    ],
    play: {
      fen: '4k3/ppp2ppp/8/8/8/5N2/PPP2PPP/4K3 w - - 0 1',
      side: 'w',
      goal: t`Tu as un cavalier de plus. Gagne des pions, puis promeus.`,
    },
  },
  philidor: {
    name: t`Finale de tours : tenir la nulle`,
    group: 'position',
    isEndgame: true,
    goal: t`La défense de Philidor, la plus utile quand tu as un pion de moins.`,
    method: [
      t`Ton roi reste sur la case de promotion, ou juste à côté.`,
      t`Garde ta tour sur la sixième rangée : le roi adverse ne peut pas avancer.`,
      t`Dès que le pion arrive sur cette rangée, descends ta tour tout en bas.`,
      t`Donne alors des échecs par derrière : le roi adverse n'a plus d'abri.`,
    ],
    play: {
      fen: '4k3/7R/r7/3KP3/8/8/8/8 b - - 0 1',
      side: 'b',
      goal: t`Tiens la nulle pendant 15 coups.`,
      hold: 15,
    },
  },
  'finale-tour': {
    name: t`Finale de tours : construire le pont`,
    group: 'position',
    isEndgame: true,
    goal: t`Gagner la finale la plus fréquente : tour et pion contre tour.`,
    method: [
      t`Ton roi est devant ton pion, sur la case de promotion. La tour adverse te donne des échecs.`,
      t`Repousse d'abord le roi adverse d'une colonne avec un échec.`,
      t`Place ta tour sur la quatrième rangée : elle servira de bouclier.`,
      t`Sors ton roi : quand les échecs arrivent, ta tour s’interpose.`,
    ],
    demo: {
      fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
      moves:
        "Rd1+ {Le roi noir doit s'éloigner d'une colonne.} Ke7 Rd4 {La clé : la tour prépare le bouclier sur la quatrième rangée.} Ra1 Kc7 {Le roi sort, la promotion est menacée.} Rc1+ Kb6 {Il avance vers sa tour.} Rb1+ Kc6 {Toujours vers la quatrième rangée.} Rc1+ Kb5 {Encore un pas.} Rb1+ Rb4 {Le bouclier est en place : plus d'échec, le pion passe.}",
    },
    play: {
      fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
      side: 'w',
      goal: t`Construis le pont et fais une dame.`,
    },
  },
};

/** Consigne affichée pour chaque thème d'exercice. */
/** Thèmes de « Problèmes » (Lichess) qui travaillent la même chose. Les autres restent sur nos exercices. */
export const LICHESS_THEMES = {
  'piece-gratuite': ['hangingPiece'],
  fourchette: ['fork'],
  clouage: ['pin'],
  enfilade: ['skewer'],
  decouverte: ['discoveredAttack'],
  'mat-en-1': ['mateIn1'],
  'mat-en-2': ['mateIn2'],
  'mat-couloir': ['backRankMate'],
};

export const PROMPTS = {
  'piece-en-danger': t`Une de tes pièces est attaquée. Trouve la meilleure réponse.`,
  'piece-gratuite': t`Ton adversaire a oublié quelque chose. Trouve-le.`,
  fourchette: t`Attaque deux cibles en même temps.`,
  clouage: t`Profite de deux pièces alignées.`,
  enfilade: t`Profite de deux pièces alignées.`,
  decouverte: t`Libère l'attaque d'une pièce qui est derrière.`,
  'mat-en-1': t`Trouve le mat en un coup.`,
  'mat-en-2': t`Trouve le mat en deux coups.`,
  'mat-couloir': t`Le roi est enfermé : trouve le mat.`,
  'parer-mat': t`Ton adversaire menace mat. Trouve la bonne défense.`,
};
