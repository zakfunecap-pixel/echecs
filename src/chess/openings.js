// Répertoire d'ouvertures à apprendre.
//
// Chaque ouverture correspond à une situation que l'utilisateur rencontre (`match`, la première qui
// convient gagne) ou à une nouveauté conseillée selon ses erreurs (voir ADVICE dans mistakes.js).
//
//   name, side     nom affiché, camp de l'utilisateur
//   match          parties concernées : expression appliquée aux coups en notation anglaise (« d4 d5 c4 »)
//   idea           ce qu'il faut retenir, en une ou deux phrases
//   plan           quoi faire une fois les coups connus
//   lines          variantes : [nom, coups]. Un texte entre accolades explique le coup qui le précède.
//
// Avant d'ajouter ou de changer une variante : `npm run check:openings` la fait vérifier par Stockfish.
import { Chess } from '../../vendor/chess.js';
import { tr } from '../i18n.js';
import { capital, readable } from './words.js';

export const OPENINGS = {
  // ---------- Avec les blancs, 1. d4 ----------
  'gambit-dame': {
    name: 'Gambit dame refusé (2…e6)',
    side: 'w',
    match: /^d4 (d5 c4 e6|e6 c4 d5|Nf6 c4 e6 Nc3 d5)/,
    idea: 'Tu attaques d5 avec le pion c, puis tu échanges pour figer le centre. Tes pièces sortent sur des cases naturelles et ton fou de d3 vise le roque.',
    plan: "Roque, puis pousse b4 et b5 pour attaquer les pions de l'aile dame, ou prépare e4 si le centre s'y prête.",
    lines: [
      [
        "Variante d'échange",
        "d4 {Un pion au centre, et la voie s'ouvre pour le fou de c1.} d5 c4 {Tu attaques d5. Si les noirs prennent, tu récupères le pion.} e6 Nc3 {Une deuxième attaque sur d5.} Nf6 cxd5 {Tu échanges au bon moment : le centre est fixé et le plan devient simple.} exd5 Bg5 {Le fou cloue le cavalier f6, qui défend d5.} Be7 e3 {Le pion d4 est soutenu et le fou de f1 peut sortir.} O-O Bd3 {Le fou vise h7, devant le roi noir.} Nbd7 Qc2 {La dame s'aligne avec le fou sur h7.} Re8 Nf3 {Dernière pièce mineure en jeu.} c6 O-O {Ton roi est à l'abri, l'ouverture est réussie.}",
      ],
      [
        'Les noirs clouent par …Fb4',
        'd4 {Un pion au centre.} d5 c4 {Tu attaques d5.} e6 Nc3 {Tu attaques d5 une deuxième fois.} Bb4 a3 {Tu demandes tout de suite au fou de se décider.} Bxc3+ bxc3 {Tu gardes la paire de fous et ton centre devient plus solide.} Nf6 cxd5 {Tu échanges ton pion doublé contre leur pion du centre.} exd5 e3 {Tu soutiens d4 et tu ouvres le fou.} O-O Bd3 {Le fou vise h7. Il reste à sortir le cavalier et à roquer.}',
      ],
      [
        'Les noirs jouent aussi …c6 (semi-slave)',
        'd4 {Un pion au centre.} d5 c4 {Tu attaques d5.} e6 Nc3 {Tu attaques d5 une deuxième fois.} c6 e3 {Solide : tu protèges c4 avec le fou de f1 si les noirs prennent.} Nf6 Nf3 {Le cavalier contrôle e5.} Nbd7 Bd3 {Le fou sort et le roque est prêt.} dxc4 Bxc4 {Tu reprends avec un fou bien placé.} b5 Bd3 {Le fou recule sur une bonne case, vers h7.}',
      ],
    ],
  },
  'slave-blancs': {
    name: 'Contre la Slave (2…c6)',
    side: 'w',
    match: /^d4 (d5 c4 c6|c6 c4 d5)/,
    idea: 'Les noirs défendent d5 avec un pion sans enfermer leur fou de c8. Sors tes cavaliers, et réponds a4 dès que les noirs prennent c4.',
    plan: 'Récupère le pion c4 avec le fou, roque, puis prépare e4.',
    lines: [
      [
        'Les noirs prennent en c4',
        "d4 {Un pion au centre.} d5 c4 {Tu attaques d5.} c6 Nc3 {Tu ajoutes une attaque sur d5.} Nf6 Nf3 {Tu développes en contrôlant e5.} dxc4 a4 {Coup important : tu empêches …b5, qui garderait le pion.} Bf5 e3 {Ton fou de f1 attaque maintenant c4.} e6 Bxc4 {Le pion est récupéré.} Bb4 O-O {Roi à l'abri. Tu peux préparer e4.}",
      ],
      [
        'Les noirs jouent …e6',
        'd4 {Un pion au centre.} d5 c4 {Tu attaques d5.} c6 Nc3 {Tu attaques d5 une deuxième fois.} Nf6 Nf3 {Développement naturel.} e6 e3 {Tu soutiens d4 et prépares le fou.} Nbd7 Bd3 {Le fou vise h7.} dxc4 Bxc4 {Tu reprends, puis tu roques.}',
      ],
      [
        'Les noirs sortent trop tôt …Ff5',
        'd4 {Un pion au centre.} d5 c4 {Tu attaques d5.} c6 Nc3 {Tu attaques d5 une deuxième fois.} Bf5 cxd5 {Tu ouvres la voie vers b7, que le fou ne défend plus.} cxd5 Qb3 {Double attaque : b7 et d5.} b6 Nf3 {Tu développes. Le pion d5 reste en danger.}',
      ],
    ],
  },
  'gambit-dame-accepte': {
    name: 'Gambit dame accepté (2…dxc4)',
    side: 'w',
    match: /^d4 d5 c4 dxc4/,
    idea: "Les noirs ont pris un pion, mais ils ont abandonné le centre. Tu récupères c4 avec le fou. S'ils s'accrochent au pion, tu les punis.",
    plan: 'Roque vite, puis occupe le centre avec tes tours et pousse e4.',
    lines: [
      [
        'La suite normale',
        "d4 {Un pion au centre.} d5 c4 {Tu proposes un pion.} dxc4 e3 {Ton fou attaque tout de suite c4.} Nf6 Bxc4 {Pion récupéré, fou actif.} e6 Nf3 {Tu développes et tu prépares le roque.} c5 O-O {Roi à l'abri avant d'ouvrir le jeu.} a6 dxc5 {Tu simplifies en gardant une position saine.}",
      ],
      [
        "Les noirs s'accrochent par …b5",
        'd4 {Un pion au centre.} d5 c4 {Tu proposes un pion.} dxc4 e3 {Ton fou attaque c4.} b5 a4 {Tu attaques la chaîne de pions à sa base.} c6 axb5 {Tu ouvres la grande diagonale vers a8.} cxb5 Qf3 {La dame attaque la tour a8, et aucun pion ne peut bloquer.} Nc6 Qxc6+ {Tu gagnes une pièce avec échec.} Bd7 Qa6 {La dame se retire en sécurité : tu as une pièce de plus.}',
      ],
      [
        'Les noirs rendent le pion par …e5',
        "d4 {Un pion au centre.} d5 c4 {Tu proposes un pion.} dxc4 e3 {Ton fou attaque c4.} e5 Bxc4 {Tu reprends d'abord le pion : pas d'échange de dames.} exd4 exd4 {Tes pièces ont des lignes ouvertes.} Nf6 Nf3 {Tu développes, puis tu roques.}",
      ],
    ],
  },
  'gambit-dame-rares': {
    name: 'Gambit dame, réponses rares',
    side: 'w',
    match: /^d4 d5 c4/,
    idea: "Après 2. c4, les noirs jouent souvent autre chose que …e6 ou …c6. Dans la plupart des cas, l'échange en d5 te donne le centre.",
    plan: 'Prends le centre avec e4 dès que possible, développe, puis roque.',
    lines: [
      [
        '2…Cf6',
        'd4 {Un pion au centre.} d5 c4 {Tu attaques d5.} Nf6 cxd5 {Le cavalier devra reprendre : tu gagneras du temps sur lui.} Nxd5 Nf3 {Tu contrôles e5 avant de pousser e4.} g6 e4 {Tu prends tout le centre en attaquant le cavalier.} Nb6 Nc3 {Tu soutiens e4.} Bg7 h3 {Tu empêches …Fg4. Ensuite : Fe2 et petit roque.}',
      ],
      [
        '2…Cc6',
        'd4 {Un pion au centre.} d5 c4 {Tu attaques d5.} Nc6 Nf3 {Tu protèges d4.} Bg4 cxd5 {Tu ouvres le jeu au bon moment.} Bxf3 gxf3 {Tu reprends avec le pion g : la dame garde d4.} Qxd5 e3 {Tu protèges d4 solidement.} e5 Nc3 {Tu développes en attaquant la dame.}',
      ],
      [
        '2…e5 (contre-gambit Albin)',
        "d4 {Un pion au centre.} d5 c4 {Tu attaques d5.} e5 dxe5 {Tu prends le pion.} d4 Nf3 {Tu attaques d4 et tu défends e5.} Nc6 g3 {Le fou va se placer sur la grande diagonale.} Bg4 Bg2 {Fou actif, roque prêt.} Qd7 O-O {Roi à l'abri, et toujours un pion de plus.}",
      ],
      [
        '2…Ff5',
        'd4 {Un pion au centre.} d5 c4 {Tu attaques d5.} Bf5 cxd5 {Tu attaques le centre laissé sans soutien.} Bxb1 Qa4+ {Le coup à trouver : échec avant de reprendre.} c6 Rxb1 {Maintenant tu reprends le fou.} Qxd5 Nf3 {Tu développes, avec la paire de fous.}',
      ],
    ],
  },
  englund: {
    name: 'Contre le gambit Englund (1…e5)',
    side: 'w',
    match: /^d4 e5/,
    idea: 'Les noirs donnent un pion pour tendre un piège. Prends-le, développe tes cavaliers, et ne cherche pas à tout garder.',
    plan: 'Avec un pion de plus et tes pièces sorties, échange des pièces et roque.',
    lines: [
      [
        'Le piège principal',
        "d4 {Un pion au centre.} e5 dxe5 {Le pion est bon à prendre.} Nc6 Nf3 {Tu défends e5 en développant.} Qe7 Bf4 {Tu défends encore e5.} Qb4+ Bd2 {Tu pares l'échec. Les noirs vont prendre en b2, c'est prévu.} Qxb2 Nc3 {Surtout pas Fc3, qui perd à cause de …Fb4. Le cavalier sort et ta dame protège la tour a1.} Bb4 Rb1 {Tu attaques la dame.} Qa3 Nd5 {Le cavalier vise c7 et le fou b4 : tu as une grosse attaque.}",
      ],
      [
        '2…f6',
        "d4 {Un pion au centre.} e5 dxe5 {Tu prends.} f6 exf6 {Tu reprends encore : l'aile roi noire est affaiblie.} Nxf6 Nf3 {Tu développes, sans chercher plus.} d5 Bg5 {Tu cloues le cavalier.}",
      ],
      [
        '2…Fc5',
        "d4 {Un pion au centre.} e5 dxe5 {Tu prends.} Bc5 Nf3 {Tu défends e5 et tu prépares le roque.} Nc6 Nc3 {Une pièce de plus en jeu.} d6 exd6 {Tu gardes ton pion d'avance.} Bxd6 Bg5 {Tu développes avec une attaque sur la dame.}",
      ],
      [
        '2…d6',
        'd4 {Un pion au centre.} e5 dxe5 {Tu prends.} d6 Nf3 {Tu développes au lieu de te presser.} Nc6 exd6 {Tu gardes un pion sain de plus.} Bxd6 Nc3 {Tu continues à sortir tes pièces.}',
      ],
    ],
  },
  moderne: {
    name: 'Contre 1…g6 et 1…d6',
    side: 'w',
    match: /^d4 (g6|d6)/,
    idea: "Les noirs te laissent le centre pour l'attaquer plus tard. Prends-le : d4 et e4, puis développe derrière tes pions.",
    plan: 'Garde ton centre protégé. Quand tout est développé, avance e5 ou d5 pour gagner de la place.',
    lines: [
      [
        'Installation classique',
        "d4 {Un pion au centre.} g6 e4 {Deux pions au centre : les noirs te les offrent.} Bg7 Nc3 {Tu soutiens e4.} d6 Nf3 {Tu soutiens d4.} Nf6 Be2 {Simple et sûr.} O-O O-O {Roi à l'abri, centre solide.}",
      ],
      [
        'Avec …a6 et …b5',
        'd4 {Un pion au centre.} g6 e4 {Tu prends le centre.} Bg7 Nc3 {Tu soutiens e4.} a6 Nf3 {Tu développes sans répondre aux coups de pion.} b5 Bd3 {Le fou protège e4.} Bb7 O-O {Tu as plus de pièces sorties que les noirs.}',
      ],
      [
        'Avec …c5',
        'd4 {Un pion au centre.} g6 e4 {Tu prends le centre.} Bg7 Nc3 {Tu soutiens e4.} c5 dxc5 {Tu prends : les noirs doivent perdre du temps avec la dame.} Qa5 Bd2 {Tu enlèves le clouage.} Qxc5 Nd5 {Le cavalier menace c7 et le fou peut chasser la dame.}',
      ],
    ],
  },
  indienne: {
    name: 'Contre 1…Cf6 (défenses indiennes)',
    side: 'w',
    match: /^d4 Nf6/,
    idea: 'Joue c4 et Cc3 pour contrôler le centre, puis place e4 si les noirs le permettent.',
    plan: "Roque, puis joue sur l'aile dame avec c5 et b4.",
    lines: [
      [
        'Est-indienne (…g6)',
        "d4 {Un pion au centre.} Nf6 c4 {Tu contrôles d5.} g6 Nc3 {Tu prépares e4.} Bg7 e4 {Tout le centre est à toi.} d6 Nf3 {Tu soutiens d4 et e5.} O-O Be2 {Tu prépares le roque.} e5 O-O {Roi à l'abri avant d'ouvrir.}",
      ],
      [
        'Nimzo-indienne (…Fb4)',
        'd4 {Un pion au centre.} Nf6 c4 {Tu contrôles d5.} e6 Nc3 {Tu prépares e4.} Bb4 e3 {Solide : tu soutiens d4 et le fou peut sortir.} O-O Bd3 {Tu contrôles e4 et vises h7.} d5 Nf3 {Tu développes et prépares le roque.}',
      ],
      [
        'Benoni (…c5)',
        'd4 {Un pion au centre.} Nf6 c4 {Tu contrôles d5.} c5 d5 {Tu avances : ce pion gêne les noirs longtemps.} e6 Nc3 {Tu soutiens d5.} exd5 cxd5 {Tu gardes un pion fort en d5.} d6 e4 {Tu renforces le centre.} g6 Nf3 {Développement naturel.}',
      ],
    ],
  },
  'd4-e6': {
    name: 'Contre 1…e6',
    side: 'w',
    match: /^d4 e6/,
    idea: 'Réponds 2. c4. Si les noirs jouent …d5, tu retrouves ton Gambit dame. Sinon, tu as plus de place au centre.',
    plan: 'Garde ton avantage au centre, développe et roque.',
    lines: [
      [
        '2…f5 (hollandaise)',
        "d4 {Un pion au centre.} e6 c4 {Tu contrôles d5 et tu restes sur ton terrain.} f5 g3 {Le fou ira en g2, face au centre.} Nf6 Bg2 {Il contrôle e4 et d5.} Be7 Nf3 {Tu développes.} O-O O-O {Roi à l'abri.}",
      ],
      [
        '2…Fb4+',
        "d4 {Un pion au centre.} e6 c4 {Tu contrôles d5.} Bb4+ Bd2 {Tu proposes l'échange.} Bxd2+ Qxd2 {Tu reprends avec la dame et tu gardes c3 pour ton cavalier.} Nf6 Nc3 {Tu contrôles d5 et e4.} d5 e3 {Solide, le fou de f1 va sortir.}",
      ],
      [
        '2…b6',
        "d4 {Un pion au centre.} e6 c4 {Tu contrôles d5.} b6 e4 {Les noirs te laissent le centre : prends-le.} Bb7 Bd3 {Tu protèges e4.} Bb4+ Bd2 {Tu pares l'échec en développant.}",
      ],
      [
        '2…c5',
        "d4 {Un pion au centre.} e6 c4 {Tu contrôles d5.} c5 d5 {Tu gagnes de l'espace.} exd5 cxd5 {Ton pion d5 gêne les noirs.} d6 Nc3 {Tu le soutiens.} Nf6 e4 {Ton centre est très fort.}",
      ],
    ],
  },
  'd4-rares': {
    name: 'Contre les réponses rares à 1. d4',
    side: 'w',
    match: /^d4 (?!d5)/,
    idea: 'Contre un coup inhabituel, la bonne réponse est presque toujours de prendre le centre.',
    plan: 'Deux pions au centre, les pièces derrière, puis le roque.',
    lines: [
      [
        '1…c5',
        'd4 {Un pion au centre.} c5 d5 {Tu avances et tu prends de la place.} d6 e4 {Tu renforces le centre.} Nf6 Nc3 {Tu défends e4.} g6 Nf3 {Tu développes.} Bg7 Be2 {Le roque est prêt.}',
      ],
      [
        '1…b6',
        'd4 {Un pion au centre.} b6 e4 {Tu prends tout le centre.} Bb7 Bd3 {Tu protèges e4.} e6 Nf3 {Tu développes.} c5 c3 {Si les noirs prennent d4, tu reprends avec un pion.}',
      ],
      [
        '1…Cc6',
        'd4 {Un pion au centre.} Nc6 d5 {Tu chasses le cavalier.} Ne5 e4 {Tu prends le centre. Tu pourras chasser encore le cavalier avec f4.} e6 dxe6 {Tu ouvres le jeu.} dxe6 Qxd8+ {Le roi noir perd le droit de roquer.} Kxd8 f4 {Tu gagnes encore du temps sur le cavalier.}',
      ],
    ],
  },

  // ---------- Avec les noirs, défense sicilienne ----------
  'sicilienne-ouverte': {
    name: 'Sicilienne ouverte (avec d4)',
    side: 'b',
    match: /^e4 c5 (Nf3 \S+( Nc3 \S+)? d4|Nc3 \S+ Nf3 \S+ d4|d4 cxd4 Nf3)/,
    idea: 'Tu échanges ton pion c contre le pion d des blancs, puis …e6 et …Dc7 te donnent une position solide et la colonne c.',
    plan: 'Roque, joue …b5 et …Fb7, et mets une tour sur la colonne c.',
    lines: [
      [
        'Avec Cc3 et le développement normal',
        'e4 c5 {Tu te bats pour le centre avec un pion de côté.} Nf3 Nc6 {Tu contrôles d4 et e5.} d4 cxd4 {Tu échanges un pion de côté contre un pion du centre.} Nxd4 e6 {Tu fermes la diagonale vers f7 et tu libères le fou.} Nc3 Qc7 {La dame contrôle e5 et la colonne c.} Be2 a6 {Tu empêches un cavalier de venir en b5 attaquer ta dame.} O-O Nf6 {Tu attaques e4 en développant.}',
      ],
      [
        'Les blancs échangent en c6',
        'e4 c5 {Tu te bats pour le centre.} Nf3 Nc6 {Tu contrôles d4.} d4 cxd4 {Tu échanges un pion de côté contre un pion du centre.} Nxd4 e6 {Solide.} Nxc6 bxc6 {Reprends avec le pion b : tu renforces d5.} Bd3 d5 {Tu prends le centre.} O-O Nf6 {Tu attaques e4 une deuxième fois.}',
      ],
      [
        'Le cavalier saute en b5',
        "e4 c5 {Tu te bats pour le centre.} Nf3 Nc6 {Tu contrôles d4.} d4 cxd4 {Bon échange pour toi.} Nxd4 e6 {Solide.} Nb5 d6 {Indispensable : tu empêches le cavalier d'entrer en d6.} c4 Nf6 {Tu attaques e4.} N1c3 a6 {Tu chasses le cavalier.} Na3 Be7 {Tu prépares le roque. Le cavalier en a3 est mal placé.}",
      ],
      [
        'Les blancs jouent d4 au deuxième coup, puis Cf3',
        "e4 c5 {Tu te bats pour le centre.} d4 cxd4 {Tu prends.} Nf3 Nc6 {Ne t'accroche pas au pion : développe.} Nxd4 e6 {Tu retrouves une sicilienne normale.} Nc3 Qc7 {La dame contrôle e5.}",
      ],
    ],
  },
  morra: {
    name: 'Contre 2. d4 (Smith-Morra)',
    side: 'b',
    match: /^e4 c5 d4/,
    idea: 'Prends les pions et développe sans te presser. Les blancs ont de l’initiative, toi un pion de plus.',
    plan: 'Roque, joue …a6 et surveille les colonnes c et d.',
    lines: [
      [
        'Les blancs offrent le pion c3',
        "e4 c5 {Tu te bats pour le centre.} d4 cxd4 {Tu prends.} c3 dxc3 {Tu acceptes le gambit : il est sain.} Nxc3 Nc6 {Tu contrôles e5 et d4.} Nf3 d6 {Tu empêches e5.} Bc4 e6 {Tu fermes la diagonale du fou vers f7.} O-O Nf6 {Tu développes.} Qe2 Be7 {Il ne reste plus qu'à roquer.}",
      ],
      [
        'Les blancs reprennent avec la dame',
        'e4 c5 {Tu te bats pour le centre.} d4 cxd4 {Tu prends.} Qxd4 Nc6 {Tu développes en attaquant la dame.} Qd1 Nf6 {Encore un développement avec attaque, sur e4.} Nc3 e6 {Tu libères le fou.} Nf3 Bb4 {Tu cloues le cavalier qui défend e4.}',
      ],
    ],
  },
  alapin: {
    name: 'Contre 2. c3 (Alapin)',
    side: 'b',
    match: /^e4 c5 c3/,
    idea: 'Le pion c3 prive le cavalier blanc de sa meilleure case. Joue …d5 tout de suite : ta dame ne sera pas chassée.',
    plan: 'Développe, roque, puis attaque le pion d4 isolé.',
    lines: [
      [
        'Les blancs échangent en d5',
        "e4 c5 {Tu te bats pour le centre.} c3 d5 {Le bon moment : Cc3 n'est pas possible.} exd5 Qxd5 {Ta dame est bien au centre.} d4 Nf6 {Tu développes.} Nf3 e6 {Solide.} Bd3 Nc6 {Tu attaques d4.} O-O cxd4 {Tu crées un pion isolé.} cxd4 Be7 {Tu prépares le roque.} Nc3 Qd6 {La dame se retire en gardant d4 à l'œil.}",
      ],
      [
        'Les blancs avancent en e5',
        'e4 c5 {Tu te bats pour le centre.} c3 d5 {Tu attaques e4.} e5 Nc6 {Tu attaques e5.} d4 Bf5 {Sors le fou avant de jouer …e6.} Nf3 e6 {Ta chaîne de pions est solide.}',
      ],
    ],
  },
  'sicilienne-cc3': {
    name: 'Contre 2. Cc3 (sicilienne fermée)',
    side: 'b',
    match: /^e4 c5 Nc3/,
    idea: 'Les blancs préparent une attaque contre ton roi. Place ton fou en g7 : il contrôle le centre et garde ton roque.',
    plan: 'Roque, puis avance …b5 et …b4 pour attaquer sur l’aile dame.',
    lines: [
      [
        'Les blancs jouent g3',
        'e4 c5 {Tu te bats pour le centre.} Nc3 Nc6 {Tu contrôles d4.} g3 g6 {Ton fou va prendre la grande diagonale.} Bg2 Bg7 {Il contrôle d4 et e5.} d3 d6 {Tu contrôles e5.} f4 e6 {Tu prépares le cavalier en e7.} Nf3 Nge7 {Le cavalier laisse la diagonale ouverte et surveille f5.}',
      ],
      [
        'Les blancs jouent f4',
        'e4 c5 {Tu te bats pour le centre.} Nc3 Nc6 {Tu contrôles d4.} f4 g6 {Tu prépares le fou.} Nf3 Bg7 {Il contrôle le centre.} Bc4 e6 {Tu fermes la diagonale vers f7.} f5 Nge7 {Tu développes en surveillant f5.}',
      ],
      [
        'Les blancs jouent Fb5',
        "e4 c5 {Tu te bats pour le centre.} Nc3 Nc6 {Tu contrôles d4.} Bb5 Nd4 {Tu évites l'échange et tu attaques le fou.} Bc4 e6 {Tu fermes la diagonale vers f7.} Nf3 Ne7 {Le cavalier soutiendra …d5.}",
      ],
    ],
  },
  'sicilienne-fou': {
    name: 'Sicilienne contre Fc4 et Fb5',
    side: 'b',
    match: /^e4 c5 (Nf3|Bc4)/,
    idea: 'Contre le fou en c4, joue …e6 puis …d5 : tu attaques le fou et tu prends le centre en même temps.',
    plan: "Roque, puis profite de ton avance au centre. Le fou blanc n'a plus de cible.",
    lines: [
      [
        'Fou en c4, les blancs roquent',
        "e4 c5 {Tu te bats pour le centre.} Nf3 Nc6 {Tu contrôles d4.} Bc4 e6 {Tu fermes la diagonale vers f7.} O-O d5 {Tu gagnes du temps sur le fou.} exd5 exd5 {Tu gardes un pion au centre.} Re1+ Be7 {Tu pares l'échec en développant.}",
      ],
      [
        'Fou en c4 et d3',
        'e4 c5 {Tu te bats pour le centre.} Nf3 Nc6 {Tu contrôles d4.} Bc4 e6 {Tu fermes la diagonale vers f7.} d3 d5 {Tu attaques le fou et le centre.} exd5 exd5 {Tu gardes un pion au centre.} Bb3 Nf6 {Tu développes, le roque suit.}',
      ],
      [
        'Fou en b5',
        'e4 c5 {Tu te bats pour le centre.} Nf3 Nc6 {Tu contrôles d4.} Bb5 e6 {Tu prépares le cavalier en e7.} O-O Nge7 {Si les blancs prennent c6, tu reprendras avec ce cavalier.} Re1 a6 {Tu demandes au fou de choisir.} Bxc6 Nxc6 {Tu as la paire de fous et des pions sains.}',
      ],
    ],
  },

  // ---------- Avec les noirs, autres débuts ----------
  slave: {
    name: 'Défense slave contre 1. d4',
    side: 'b',
    match: /^d4/,
    idea: "Tu défends d5 avec …c6 : le fou de c8 reste libre de sortir. C'est solide et facile à retenir.",
    plan: 'Sors le fou de c8 avant de jouer …e6, roque, puis pousse …c5 ou …e5.',
    lines: [
      [
        'Ligne principale',
        'd4 d5 {Tu occupes le centre.} c4 c6 {Tu défends d5 sans enfermer ton fou.} Nf3 Nf6 {Développement naturel.} Nc3 dxc4 {Tu prends au bon moment.} a4 Bf5 {Le fou sort avant …e6.} e3 e6 {Maintenant tu fermes la position.} Bxc4 Bb4 {Tu cloues le cavalier.} O-O O-O {Tout est développé.}',
      ],
      [
        "Variante d'échange",
        'd4 d5 {Tu occupes le centre.} c4 c6 {Tu défends d5.} cxd5 cxd5 {Tu reprends vers le centre.} Nc3 Nf6 {Développement.} Bf4 Nc6 {Tu attaques d4.} e3 Bf5 {Ton fou sort aussi.} Nf3 e6 {Position équilibrée et sans danger.}',
      ],
      [
        'Contre le système de Londres (Ff4)',
        "d4 d5 {Tu occupes le centre.} Bf4 Nf6 {Développement.} e3 c5 {Tu attaques d4 tout de suite.} c3 Nc6 {Tu ajoutes une attaque sur d4.} Nd2 e6 {Solide.} Ngf3 Bd6 {Tu proposes l'échange de leur meilleur fou.} Bg3 O-O {Roi à l'abri.}",
      ],
      [
        'Contre 2. e4 (Blackmar-Diemer)',
        "d4 d5 {Tu occupes le centre.} e4 dxe4 {Tu prends le pion.} Nc3 Nf6 {Tu le défends en développant.} f3 exf3 {Tu gardes ton pion d'avance.} Nxf3 g6 {Ton fou en g7 protégera le roque.}",
      ],
    ],
  },
  'debuts-rares': {
    name: 'Contre les débuts rares',
    side: 'b',
    match: /^(?!e4|d4)/,
    idea: 'Quand les blancs ne prennent pas le centre, prends-le toi-même au lieu de jouer …c5 par habitude.',
    plan: 'Un ou deux pions au centre, les cavaliers, les fous, puis le roque.',
    lines: [
      [
        'Contre 1. Cf3',
        'Nf3 d5 {Tu prends le centre : e4 devient difficile.} d4 Nf6 {Développement naturel.} Bf4 c5 {Tu attaques d4.} e3 Nc6 {Tu ajoutes une attaque.} c3 e6 {Solide, le fou de f8 va sortir.}',
      ],
      [
        'Contre 1. b3',
        'b3 e5 {Tu occupes le centre.} Bb2 Nc6 {Tu défends e5.} e3 d5 {Deux pions au centre.} Bb5 Bd6 {Tu défends encore e5.} Nf3 f6 {Ton centre tient bien.}',
      ],
      [
        'Contre 1. c4',
        "c4 e5 {Tu occupes le centre.} Nc3 Nf6 {Tu contrôles d5 et e4.} Nf3 Nc6 {Tu défends e5.} g3 d5 {Tu ouvres le centre au bon moment.} cxd5 Nxd5 {Ton cavalier est bien placé.} Bg2 Nb6 {Il s'écarte du fou de g2.}",
      ],
      [
        'Contre 1. h3',
        'h3 e5 {Les blancs ont perdu un temps : prends le centre.} e4 Nf6 {Tu attaques e4.} Nc3 Bb4 {Tu mets la pression sur le cavalier et tu prépares le roque.}',
      ],
      [
        'Contre 1. e3',
        'e3 d5 {Tu prends le centre.} d4 Nf6 {Tu contrôles e4.} Nf3 Bf5 {Le fou sort avant …e6.} Bd3 e6 {Solide, le fou est protégé.}',
      ],
      [
        'Contre 1. f4',
        "f4 d5 {Tu contrôles e4.} Nf3 g6 {Ton fou va viser le centre.} e3 Bg7 {Il contrôle e5.} Be2 Nf6 {Développement.} O-O O-O {Roi à l'abri.}",
      ],
    ],
  },

  // ---------- Nouveautés conseillées selon les erreurs ----------
  'caro-kann': {
    name: 'Caro-Kann (1…c6)',
    side: 'b',
    match: /^e4 c6/,
    idea: 'Tu prépares …d5 avec un pion. Tes pièces sortent sans se gêner et ton roi est rarement attaqué tôt.',
    plan: 'Sors le fou de c8 avant …e6, développe, puis pousse …c5.',
    lines: [
      [
        'Ligne classique',
        'e4 c6 {Tu prépares …d5.} d4 d5 {Tu attaques e4.} Nc3 dxe4 {Tu échanges pour libérer ton jeu.} Nxe4 Bf5 {Le fou sort en attaquant le cavalier.} Ng3 Bg6 {Il se retire en sécurité.} h4 h6 {Tu donnes une case de fuite au fou.} Nf3 Nd7 {Tu empêches le cavalier de venir en e5.}',
      ],
      [
        "Variante d'avance",
        'e4 c6 {Tu prépares …d5.} d4 d5 {Tu attaques e4.} e5 Bf5 {Le fou sort avant …e6.} Nf3 e6 {Chaîne solide.} Be2 c5 {Tu attaques la base du centre blanc.} O-O Nc6 {Tu ajoutes une attaque sur d4.}',
      ],
      [
        "Variante d'échange",
        'e4 c6 {Tu prépares …d5.} d4 d5 {Tu attaques e4.} exd5 cxd5 {Tu reprends vers le centre.} Bd3 Nc6 {Tu attaques d4.} c3 Nf6 {Développement.} Bf4 Bg4 {Le fou sort avant …e6.}',
      ],
      [
        'Deux cavaliers',
        "e4 c6 {Tu prépares …d5.} Nc3 d5 {Tu attaques e4.} Nf3 Bg4 {Tu cloues le cavalier.} h3 Bxf3 {Tu échanges sans perdre de temps.} Qxf3 e6 {Solide.} d4 dxe4 {Tu prends : le pion d4 n'est plus défendu par la dame.}",
      ],
    ],
  },
  e5: {
    name: 'Défense classique (1…e5)',
    side: 'b',
    match: /^e4 e5/,
    idea: 'Tu prends ta part du centre et tu développes vite. Les combinaisons arrivent souvent : parfait pour progresser en tactique.',
    plan: 'Cavaliers, fou, roque, puis …d6 ou …d5.',
    lines: [
      [
        'Italienne, petit roque rapide',
        "e4 e5 {Tu occupes le centre.} Nf3 Nc6 {Tu défends e5.} Bc4 Bc5 {Ton fou vise f2.} O-O Nf6 {Tu attaques e4.} d3 O-O {Roi à l'abri dès le cinquième coup.}",
      ],
      [
        'Le cavalier attaque f7',
        "e4 e5 {Tu occupes le centre.} Nf3 Nc6 {Tu défends e5.} Bc4 Nf6 {Tu attaques e4.} Ng5 d5 {La seule bonne réponse : tu bloques le fou.} exd5 Na5 {Évite de reprendre en d5, c'est dangereux. Attaque le fou.} Bb5+ c6 {Tu ouvres le jeu.} dxc6 bxc6 {Tu as un pion de moins mais tes pièces sortent vite.}",
      ],
      [
        'Partie espagnole',
        'e4 e5 {Tu occupes le centre.} Nf3 Nc6 {Tu défends e5.} Bb5 a6 {Tu demandes au fou de choisir.} Ba4 Nf6 {Tu attaques e4.} O-O Be7 {Tu prépares le roque.} Re1 b5 {Maintenant e5 est menacé : tu chasses le fou.} Bb3 d6 {Tu consolides e5.}',
      ],
      [
        'Contre le mat du berger',
        'e4 e5 {Tu occupes le centre.} Qh5 Nc6 {Tu défends e5.} Bc4 g6 {Tu pares le mat en f7 et tu attaques la dame.} Qf3 Nf6 {Tu bloques la nouvelle menace en f7.}',
      ],
    ],
  },
  londres: {
    name: 'Système de Londres (2. Ff4)',
    side: 'w',
    match: /^d4 \S+ (Bf4|Nf3 \S+ Bf4)/,
    idea: 'Les mêmes coups contre presque tout : d4, Ff4, e3, Cf3, c3. Ta position est solide et tu réfléchis moins en début de partie.',
    plan: 'Fou en d3, cavalier en e5, puis attaque sur le roi.',
    lines: [
      [
        'Contre …d5 et …c5',
        'd4 {Un pion au centre.} d5 Bf4 {Le fou sort avant e3.} Nf6 e3 {Tu soutiens d4.} e6 Nf3 {Tu contrôles e5.} c5 c3 {Tu renforces d4.} Nc6 Nbd2 {Le cavalier soutiendra e4 et e5.} Bd6 Bg3 {Tu gardes ton bon fou.}',
      ],
      [
        'Contre …g6',
        'd4 {Un pion au centre.} Nf6 Bf4 {Le fou sort avant e3.} g6 e3 {Tu soutiens d4.} Bg7 Nf3 {Tu contrôles e5.} O-O Be2 {Tu prépares le roque.} d6 h3 {Une case de retrait pour ton fou.}',
      ],
      [
        'Contre …Db6',
        "d4 {Un pion au centre.} d5 Bf4 {Le fou sort avant e3.} c5 e3 {Tu soutiens d4.} Nc6 c3 {Tu renforces d4.} Qb6 Qb3 {Tu défends b2 et tu proposes l'échange des dames.}",
      ],
    ],
  },
  italienne: {
    name: 'Partie italienne',
    side: 'w',
    match: /^e4 e5/,
    idea: 'Le fou en c4 vise f7, le point faible des noirs. Le jeu est ouvert et tu apprends à voir les combinaisons.',
    plan: 'Roque, puis prépare d4 avec c3.',
    lines: [
      [
        'Avec …Fc5',
        "e4 {Un pion au centre.} e5 Nf3 {Tu attaques e5.} Nc6 Bc4 {Le fou vise f7.} Bc5 c3 {Tu prépares d4.} Nf6 d3 {Solide, tu gardes d4 pour plus tard.} d6 O-O {Roi à l'abri.} O-O h3 {Tu empêches un clouage en g4.}",
      ],
      [
        'Avec …Cf6',
        "e4 {Un pion au centre.} e5 Nf3 {Tu attaques e5.} Nc6 Bc4 {Le fou vise f7.} Nf6 d3 {Tu défends e4.} Be7 O-O {Roi à l'abri.} O-O Re1 {Tu soutiens e4.}",
      ],
      [
        'Avec …d6',
        'e4 {Un pion au centre.} e5 Nf3 {Tu attaques e5.} d6 d4 {Tu ouvres le centre tout de suite.} exd4 Nxd4 {Ton cavalier est au centre.} Nf6 Nc3 {Tu défends e4.}',
      ],
    ],
  },
};

// La notation reste dans ce fichier, plus rapide à écrire ; l'écran reçoit des mots.
for (const opening of Object.values(OPENINGS)) {
  for (const field of ['name', 'idea', 'plan']) opening[field] = readable(tr(opening[field]));
}

/**
 * Lit une suite de coups commentée : « d4 {Un pion au centre.} d5 c4 {…} ».
 * @returns {(import('../../vendor/chess.js').Move & {n: number, note: string})[]}
 */
export function parseLine(text, fen) {
  const chess = new Chess(fen);
  const moves = [];
  for (const token of text.match(/\{[^}]*\}|\S+/g)) {
    if (token.startsWith('{')) moves.at(-1).note = readable(tr(token.slice(1, -1)));
    else {
      const n = chess.moveNumber();
      moves.push(Object.assign(chess.move(token), { n, note: '' }));
    }
  }
  return moves;
}

const cache = new Map();

/** Variantes d'une ouverture : { id, name, moves }. */
export function linesOf(openingId) {
  if (!cache.has(openingId)) {
    const lines = OPENINGS[openingId].lines.map(([name, text], i) => ({
      id: `${openingId}/${i}`,
      name: capital(readable(tr(name))),
      moves: parseLine(text),
    }));
    cache.set(openingId, lines);
  }
  return cache.get(openingId);
}

/** Position sans les compteurs : la même position peut venir d'un autre ordre de coups. */
export const positionKey = (fen) => fen.split(' ').slice(0, 4).join(' ');
