// Ouvertures proposées. `moves` est en notation anglaise (SAN), celle de chess.js.

/** @type {Record<string, {name: string, side: 'w'|'b', moves: string}>} */
export const OPENINGS = {
  'gambit-dame': {
    name: 'Gambit dame, installation simple',
    side: 'w',
    moves: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3',
  },
  londres: { name: 'Système de Londres', side: 'w', moves: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3' },
  italienne: { name: 'Partie italienne', side: 'w', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3' },
  'caro-kann': { name: 'Caro-Kann', side: 'b', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6' },
  'caro-kann-avance': { name: 'Caro-Kann', side: 'b', moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5' },
  'e5-roque': {
    name: 'Défense classique 1…e5, petit roque rapide',
    side: 'b',
    moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 O-O',
  },
  'e5-classique': { name: 'Défense classique 1…e5', side: 'b', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5' },
  slave: { name: 'Défense slave', side: 'b', moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5' },
};
