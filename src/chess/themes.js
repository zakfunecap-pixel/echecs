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

export const LESSONS = {
  // ---------- Tactique ----------
  'pieces-en-danger': {
    name: 'Sauver ses pièces attaquées',
    group: 'pieces',
    goal: "Remarquer à temps qu'une pièce est attaquée, et choisir la meilleure façon de la sauver.",
    method: [
      "Après chaque coup adverse, demande-toi : qu'est-ce que ce coup attaque, et qu'est-ce qu'il ne défend plus ?",
      'Compte les attaquants et les défenseurs de la pièce. Une pièce attaquée par une pièce moins chère est en danger même si elle est défendue.',
      'Cherche dans cet ordre : une contre-attaque plus forte, une fuite avec menace, une protection, puis une simple fuite.',
    ],
    puzzles: ['piece-en-danger'],
  },
  'pieces-gratuites': {
    name: 'Prendre ce qui est gratuit',
    group: 'occasion',
    goal: 'Voir les pièces que ton adversaire laisse sans défense avant de suivre ton propre plan.',
    method: [
      'Avant chaque coup, regarde les prises possibles, même celles qui ont l’air absurdes.',
      'Repère les pièces adverses que rien ne protège : ce sont tes cibles pour tout le reste de la partie.',
      'Avant de prendre, vérifie une seule chose : que se passe-t-il si ton adversaire donne échec juste après ?',
    ],
    puzzles: ['piece-gratuite'],
  },
  fourchette: {
    name: 'La double attaque',
    group: 'tactique',
    goal: "Attaquer deux cibles d'un seul coup : ton adversaire ne peut en sauver qu'une.",
    method: [
      'Cherche deux cibles : le roi, la dame, ou des pièces sans défense.',
      "Pour le cavalier, regarde les cases d'où il attaque les deux. Des cibles sur la même couleur de case sont un bon signe.",
      "Les doubles attaques les plus fortes commencent par un échec : l'adversaire n'a pas le choix.",
      'En défense : ne laisse pas ton roi et ta dame sur deux cases accessibles au même cavalier.',
    ],
    puzzles: ['fourchette'],
  },
  clouage: {
    name: 'Le clouage et l’enfilade',
    group: 'tactique',
    goal: 'Exploiter deux pièces placées sur la même ligne ou la même diagonale.',
    method: [
      'Clouage : la pièce de devant ne peut plus bouger, car elle protège une pièce plus importante. Attaque-la une deuxième fois, avec un pion si possible.',
      'Enfilade : la pièce importante est devant. Elle doit partir, et tu prends celle de derrière.',
      "Une pièce clouée ne défend plus vraiment : ce qu'elle semble protéger est souvent à prendre.",
      "En défense : évite d'aligner ton roi et ta dame face à une tour, un fou ou une dame.",
    ],
    puzzles: ['clouage', 'enfilade'],
  },
  decouverte: {
    name: "L'attaque à la découverte",
    group: 'tactique',
    goal: "Bouger une pièce pour libérer l'attaque de celle qui est derrière.",
    method: [
      'Repère tes tours, tes fous et ta dame qui visent une cible à travers une de tes propres pièces.',
      'La pièce qui bouge est libre de faire des dégâts : échec, prise, menace sur la dame.',
      "La découverte avec échec est la plus forte : l'autre pièce peut prendre presque n'importe quoi.",
      "En défense : méfie-toi quand ta dame ou ton roi est en face d'une tour, même s'il y a une pièce entre les deux.",
    ],
    puzzles: ['decouverte'],
  },
  'mater-vite': {
    name: 'Mater en un ou deux coups',
    group: 'occasion',
    goal: 'Terminer la partie dès que le mat existe, au lieu de gagner du matériel.',
    method: [
      'Regarde toujours tous les échecs possibles avant de jouer autre chose.',
      'Compte les cases de fuite du roi. À zéro ou une case, cherche le mat sérieusement.',
      'Pour un mat en deux, cherche le coup qui enlève la dernière case de fuite, ou un échec qui force le roi.',
    ],
    puzzles: ['mat-en-1', 'mat-en-2'],
  },
  couloir: {
    name: 'Le mat du couloir',
    group: 'mat',
    goal: 'Punir un roi enfermé derrière ses pions, et ne jamais subir ce mat.',
    method: [
      'Si les trois pions devant le roi n’ont pas bougé, une tour ou une dame sur la dernière rangée fait mat.',
      'Cherche à éloigner ou à échanger la pièce qui garde cette rangée.',
      "En défense : donne une case de fuite à ton roi avec h3 ou h6 quand tu as un temps libre, surtout avant d'envoyer tes tours attaquer.",
    ],
    puzzles: ['mat-couloir'],
  },
  'parer-mat': {
    name: 'Parer une menace de mat',
    group: 'mat',
    goal: 'Voir la menace un coup avant, et trouver la défense qui ne coûte rien.',
    method: [
      'Quand la dame adverse s’approche de ton roi, demande-toi : si je ne fais rien, y a-t-il mat ?',
      'Trois défenses : bloquer la ligne, protéger la case du mat, ou donner de l’air au roi.',
      'Préfère la défense qui attaque quelque chose en même temps.',
      "Un cavalier en f3 ou f6 garde h2 ou h7 : ne l'éloigne pas sans raison.",
    ],
    puzzles: ['parer-mat'],
  },

  // ---------- Stratégie ----------
  'echanger-devant': {
    name: "Échanger quand tu as l'avantage",
    group: 'occasion',
    isStrategy: true,
    goal: 'Transformer une pièce de plus en victoire, sans prendre de risque.',
    method: [
      'Avec une pièce de plus, échange les pièces, pas les pions. Moins il reste de pièces, plus ton avantage pèse.',
      "Propose surtout l'échange des dames : sans dame, ton adversaire n'a presque plus d'attaque.",
      'Avant de chercher un gain de plus, enlève les menaces adverses.',
      "Quand tu es en retard de matériel, fais l'inverse : garde les pièces et complique le jeu.",
    ],
    play: {
      fen: '3r2k1/pp3ppp/2n2q2/8/8/2N1BQ2/PP3PPP/3R2K1 w - - 0 1',
      side: 'w',
      goal: 'Tu as un fou de plus. Échange les pièces et gagne.',
    },
  },
  'attaque-roque': {
    name: 'Attaquer un roi roqué : le sacrifice en h7',
    group: 'tactique',
    isStrategy: true,
    goal: 'Reconnaître le moment où ton fou peut se donner en h7 pour ouvrir le roi.',
    method: [
      'Il faut trois choses : un fou qui vise h7, un cavalier qui peut aller en g5, et une dame qui peut aller en h5.',
      "Vérifie que le cavalier noir n'est plus en f6 : c'est lui qui défend h7.",
      'Ton pion en e5 aide beaucoup : il chasse ce cavalier et prend des cases au roi.',
      "Si une des trois conditions manque, prépare-la d'abord.",
    ],
    demo: {
      fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 1 7',
      moves:
        "Bxh7+ {Le fou se donne pour sortir le roi de son abri.} Kxh7 Ng5+ {Le cavalier arrive avec échec : la dame peut suivre.} Kg8 Qh5 {Mat menacé en h7. Le cavalier noir n'est plus là pour défendre.} Re8 Qxf7+ {Tu prends avec échec et tu gardes l'attaque.} Kh8 Qh5+ {La dame revient avec échec.} Kg8 Qh7+ {Le roi est poussé vers le centre.} Kf8 Qh8+ {Encore un échec.} Ke7 Qxg7# {Le roi n'a plus de case : mat.}",
    },
    play: {
      fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 1 7',
      side: 'w',
      goal: 'Sacrifie en h7 et mène l’attaque jusqu’au bout.',
    },
  },
  'tour-septieme': {
    name: 'Les tours : colonne ouverte et septième rangée',
    group: 'position',
    isStrategy: true,
    goal: "Donner du travail à tes tours : c'est souvent le meilleur plan quand tu ne sais pas quoi jouer.",
    method: [
      'Dès qu’une colonne n’a plus de pion, mets-y une tour avant ton adversaire.',
      'Entre ensuite sur la septième rangée : la tour attaque les pions et enferme le roi.',
      'Avec deux tours, place-les l’une derrière l’autre sur la même colonne.',
      "Une tour active vaut souvent mieux qu'un pion.",
    ],
    demo: {
      fen: 'r5k1/pp3ppp/8/8/8/8/PP3PPP/2R3K1 w - - 0 1',
      moves:
        "Rc7 {La tour entre sur la septième rangée et attaque b7.} b5 Kf1 {Le roi s'approche du centre : en finale, c'est une pièce forte.} a5 Rb7 {La tour attaque le pion par le côté.}",
    },
    play: {
      fen: 'r5k1/pp3ppp/8/8/8/8/PP3PPP/2R3K1 w - - 0 1',
      side: 'w',
      goal: 'Prends la septième rangée et essaie de gagner un pion.',
    },
  },
  'pion-isole': {
    name: 'Jouer contre un pion isolé',
    group: 'position',
    isStrategy: true,
    goal: "Attaquer un pion qu'aucun autre pion ne peut défendre.",
    method: [
      'Bloque-le : place une pièce juste devant, un cavalier de préférence.',
      'Attaque-le ensuite avec tes tours et ta dame sur la même colonne.',
      'Échange les pièces légères : le pion devient une vraie faiblesse en finale.',
      'Si c’est toi qui as le pion isolé, garde les pièces et attaque avant la finale.',
    ],
    play: {
      fen: '3r2k1/pp3ppp/4pn2/8/3P4/5N2/PP3PPP/3R2K1 b - - 0 1',
      side: 'b',
      goal: 'Bloque le pion d4, attaque-le et essaie de le gagner.',
    },
  },
  opposition: {
    name: 'Finale roi et pion : l’opposition',
    group: 'position',
    isStrategy: true,
    goal: 'Gagner avec un seul pion de plus, là où beaucoup de parties se jouent.',
    method: [
      'Le roi passe devant le pion, pas derrière.',
      "Deux rois face à face avec une case entre eux : celui qui n'a pas le trait a l'opposition, et l'autre doit céder.",
      "Avec ton roi sur la sixième rangée devant ton pion, c'est gagné quel que soit le trait (sauf avec un pion au bord).",
      "En défense, garde ton roi juste devant le pion et reprends l'opposition.",
    ],
    demo: {
      fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1',
      moves:
        "Ke6 {Le roi prend la sixième rangée, devant son pion, avec l'opposition.} Kd8 Kf7 {Le roi contrôle la case de promotion.} Kd7 e5 {Maintenant le pion avance sous la protection du roi.} Kd8 e6 {Rien ne l'arrête.} Kc7 e7 {Le pion sera dame au prochain coup.}",
    },
    play: {
      fen: '4k3/8/8/8/4K3/4P3/8/8 w - - 0 1',
      side: 'w',
      goal: 'Fais passer ton roi devant le pion, puis promeus-le.',
    },
  },
  'finale-tour': {
    name: 'Finale de tours : construire le pont',
    group: 'position',
    isStrategy: true,
    goal: 'Gagner la finale la plus fréquente : tour et pion contre tour.',
    method: [
      'Ton roi est devant ton pion, sur la case de promotion. La tour adverse te donne des échecs.',
      "Repousse d'abord le roi adverse d'une colonne avec un échec.",
      'Place ta tour sur la quatrième rangée : elle servira de bouclier.',
      'Sors ton roi : quand les échecs arrivent, ta tour s’interpose.',
    ],
    demo: {
      fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
      moves:
        "Rd1+ {Le roi noir doit s'éloigner d'une colonne.} Ke7 Rd4 {La clé : la tour prépare le bouclier sur la quatrième rangée.} Ra1 Kc7 {Le roi sort, la promotion est menacée.} Rc1+ Kb6 {Il avance vers sa tour.} Rb1+ Kc6 {Toujours vers la quatrième rangée.} Rc1+ Kb5 {Encore un pas.} Rb1+ Rb4 {Le bouclier est en place : plus d'échec, le pion passe.}",
    },
    play: {
      fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
      side: 'w',
      goal: 'Construis le pont et fais une dame.',
    },
  },
};

/** Consigne affichée pour chaque thème d'exercice. */
export const PROMPTS = {
  'piece-en-danger': 'Une de tes pièces est attaquée. Trouve la meilleure réponse.',
  'piece-gratuite': 'Ton adversaire a oublié quelque chose. Trouve-le.',
  fourchette: 'Attaque deux cibles en même temps.',
  clouage: 'Profite de deux pièces alignées.',
  enfilade: 'Profite de deux pièces alignées.',
  decouverte: "Libère l'attaque d'une pièce qui est derrière.",
  'mat-en-1': 'Trouve le mat en un coup.',
  'mat-en-2': 'Trouve le mat en deux coups.',
  'mat-couloir': 'Le roi est enfermé : trouve le mat.',
  'parer-mat': 'Ton adversaire menace mat. Trouve la bonne défense.',
};
