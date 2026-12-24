// Parties célèbres, à rejouer dans « Parties de légende ». Les coups d'une partie sont des faits : ils
// appartiennent à tout le monde. Les textes sont écrits pour l'appli.
//
//   side   camp qu'on joue
//   from   numéro du premier coup à deviner ; avant, la partie se déroule seule
//   to     dernier coup à deviner ; ensuite la fin se déroule seule
//   story  ce qui s'est passé, montré à la fin
import { t } from '../i18n.js';

export const LEGENDS = [
  {
    id: 'legal',
    name: t`Le piège de Légal`,
    who: 'Légal – Saint-Brie',
    year: 1750,
    side: 'w',
    from: 5,
    hook: t`Donner sa dame, et faire mat avec trois petites pièces.`,
    story: t`Le fou noir croyait tenir le cavalier. Il a pris la dame, et le roi s’est retrouvé cerné. À retenir : une pièce clouée peut quand même bouger, si elle fait mieux.`,
    moves: 'e4 e5 Bc4 d6 Nf3 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#',
  },
  {
    id: 'opera',
    name: t`La partie de l’opéra`,
    who: 'Morphy – Brunswick, Isouard',
    year: 1858,
    side: 'w',
    from: 9,
    hook: t`Jouée dans une loge de l’opéra de Paris, pendant le spectacle.`,
    story: t`Morphy a sorti toutes ses pièces avant d’attaquer, pendant que les Noirs perdaient du temps. À la fin, il donne même sa dame : la tour et le fou suffisent.`,
    moves:
      'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#',
  },
  {
    id: 'immortelle',
    name: t`L’immortelle`,
    who: 'Anderssen – Kieseritzky',
    year: 1851,
    side: 'w',
    from: 17,
    hook: t`Deux tours, un fou, puis la dame : tout donné, et mat.`,
    story: t`Les Noirs ont mangé presque toutes les pièces blanches, mais leurs propres pièces sont restées chez elles. Trois pièces qui travaillent valent mieux qu’une armée qui dort.`,
    moves:
      'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#',
  },
  {
    id: 'toujours-jeune',
    name: t`La toujours jeune`,
    who: 'Anderssen – Dufresne',
    year: 1852,
    side: 'w',
    from: 19,
    hook: t`Les Noirs menacent mat, mais les Blancs vont plus vite.`,
    story: t`Un coup calme de la tour, puis la dame donnée pour ouvrir la colonne : le double échec ne laisse aucune chance au roi resté au centre.`,
    moves:
      'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#',
  },
  {
    id: 'reti',
    name: t`Onze coups suffisent`,
    who: 'Réti – Tartakover',
    year: 1910,
    side: 'w',
    from: 9,
    hook: t`La dame donnée sur une case vide, et mat deux coups après.`,
    story: t`La dame attire le roi sur la colonne, et le double échec le finit. Quand deux pièces donnent échec en même temps, on ne peut ni prendre ni parer : il faut fuir.`,
    moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4 Qd8+ Kxd8 Bg5+ Kc7 Bd8#',
  },
  {
    id: 'lasker-thomas',
    name: t`La promenade du roi`,
    who: 'Edward Lasker – Thomas',
    year: 1912,
    side: 'w',
    from: 11,
    hook: t`Le roi noir traverse tout l’échiquier, échec après échec.`,
    story: t`La dame prend un pion et force le roi à sortir. Ensuite, chaque coup est un échec, et le roi noir finit mat chez les Blancs.`,
    moves:
      'd4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7 Qxh7+ Kxh7 Nxf6+ Kh6 Neg4+ Kg5 h4+ Kf4 g3+ Kf3 Be2+ Kg2 Rh2+ Kg1 Kd2#',
  },
  {
    id: 'siecle',
    name: t`La partie du siècle`,
    who: 'Byrne – Fischer',
    year: 1956,
    side: 'b',
    from: 11,
    to: 21,
    hook: t`Bobby Fischer a 13 ans, et il laisse sa dame.`,
    story: t`Fischer donne sa dame, et ses petites pièces la remboursent en promenant le roi blanc d’échec en échec. Une dame seule ne bat pas une équipe.`,
    moves:
      'Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#',
  },
  {
    id: 'rubinstein',
    name: t`L’immortelle de Rubinstein`,
    who: 'Rotlewi – Rubinstein',
    year: 1907,
    side: 'b',
    from: 20,
    hook: t`Une tour, la dame, encore une tour : les Noirs donnent tout.`,
    story: t`Les deux fous noirs visaient le roi depuis longtemps. Une fois les lignes ouvertes, chaque prise des Blancs ouvre une porte de plus.`,
    moves:
      'd4 d5 Nf3 e6 e3 c5 c4 Nc6 Nc3 Nf6 dxc5 Bxc5 a3 a6 b4 Bd6 Bb2 O-O Qd2 Qe7 Bd3 dxc4 Bxc4 b5 Bd3 Rd8 Qe2 Bb7 O-O Ne5 Nxe5 Bxe5 f4 Bc7 e4 Rac8 e5 Bb6+ Kh1 Ng4 Be4 Qh4 g3 Rxc3 gxh4 Rd2 Qxd2 Bxe4+ Qg2 Rh3',
  },
  {
    id: 'steinitz',
    name: t`La tour qu’on ne peut pas prendre`,
    who: 'Steinitz – von Bardeleben',
    year: 1895,
    side: 'w',
    from: 17,
    hook: t`Une tour se jette dans le camp noir, et personne n’ose la toucher.`,
    story: t`La tour blanche est attaquée à chaque coup, mais la prendre perd toujours. Les Noirs sont partis sans un mot en voyant la suite.`,
    moves:
      'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Nc3 d5 exd5 Nxd5 O-O Be6 Bg5 Be7 Bxd5 Bxd5 Nxd5 Qxd5 Bxe7 Nxe7 Re1 f6 Qe2 Qd7 Rac1 c6 d5 cxd5 Nd4 Kf7 Ne6 Rhc8 Qg4 g6 Ng5+ Ke8 Rxe7+ Kf8 Rf7+ Kg8 Rg7+ Kh8 Rxh7+',
  },
  {
    id: 'kasparov',
    name: t`Le chef-d’œuvre de Kasparov`,
    who: 'Kasparov – Topalov',
    year: 1999,
    side: 'w',
    from: 24,
    to: 31,
    hook: t`Le roi noir est attiré à l’autre bout de l’échiquier.`,
    story: t`Kasparov donne une tour, puis une autre, et le roi noir part se promener au milieu des pièces blanches. C’est l’une des plus belles combinaisons jamais jouées.`,
    moves:
      'e4 d6 d4 Nf6 Nc3 g6 Be3 Bg7 Qd2 c6 f3 b5 Nge2 Nbd7 Bh6 Bxh6 Qxh6 Bb7 a3 e5 O-O-O Qe7 Kb1 a6 Nc1 O-O-O Nb3 exd4 Rxd4 c5 Rd1 Nb6 g3 Kb8 Na5 Ba8 Bh3 d5 Qf4+ Ka7 Rhe1 d4 Nd5 Nbxd5 exd5 Qd6 Rxd4 cxd4 Re7+ Kb6 Qxd4+ Kxa5 b4+ Ka4 Qc3 Qxd5 Ra7 Bb7 Rxb7 Qc4 Qxf6 Kxa3 Qxa6+ Kxb4 c3+ Kxc3 Qa1+ Kd2 Qb2+ Kd1 Bf1 Rd2 Rd7 Rxd7 Bxc4 bxc4 Qxh8 Rd3 Qa8 c3 Qa4+ Ke1 f4 f5 Kc1 Rd2 Qa7',
  },
  {
    id: 'carls',
    name: t`Finir proprement`,
    who: 'Schuster – Carls',
    year: 1914,
    side: 'b',
    from: 5,
    hook: t`Un pion gourmand, une colonne ouverte, et c’est fini en dix coups.`,
    story: t`Les Blancs ont pris un fou sans regarder derrière. La tour noire a pris à son tour, et le pion est arrivé au bout. Avant de prendre, demande-toi toujours ce que ça ouvre.`,
    moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng3 h5 Bg5 h4 Bxf6 hxg3 Be5 Rxh2 Rxh2 Qa5+ c3 Qxe5+ dxe5 gxh2',
  },
];
