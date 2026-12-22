// Classement des grosses erreurs de Zak et conseil d'ouverture associé. S'appuie sur analysis.js (review).
import { line } from './analysis.js';
import { Chess } from './chess.js';
const V={p:1,n:3,b:3,r:5,q:9,k:0};
export const balance=(fen,s)=>{let t=0;for(const c of fen.split(' ')[0])if(/[a-z]/i.test(c))t+=V[c.toLowerCase()]*((c===c.toUpperCase())===(s==='w')?1:-1);return t};
export function swing(fen,ln,side){let k=Math.min(5,ln.length);while(k<ln.length&&ln[k-1]?.captured)k++;if(!k||(k===ln.length&&ln[k-1].captured&&k>1))k=Math.max(0,k-1);return k?balance(ln[k-1].after,side)-balance(fen,side):0}
const nullFen=f=>{const p=f.split(' ');p[1]=p[1]==='w'?'b':'w';p[3]='-';return p.join(' ')};
const caps=(fen,to)=>{try{return new Chess(fen).moves({verbose:true}).some(m=>m.to===to&&m.captured)}catch{return false}};
export function classify(m,a,b){ // a,b evals before / after
 const s=m.color==='w'?1:-1,rep=line(m.after,b.pv,10),bl=line(m.before,a.pv,10),r=rep[0];
 if(b.mate!=null&&b.mate*s<0&&!(a.mate!=null&&a.mate*s<0))return'mat';
 if(a.mate!=null&&a.mate*s>0&&!(b.mate!=null&&b.mate*s>0))return'occasion';
 const took=balance(m.after,m.color)-balance(m.before,m.color),lost=-swing(m.after,rep,m.color)-took,gain=swing(m.before,bl,m.color);
 if(lost>=2){
  if(r.captured&&V[r.captured]>=3){ if(r.to===m.to)return'piece_mal_posee'; return caps(nullFen(m.before),r.to)?'menace_ignoree':'piece_decouverte'}
  return'tactique'}
 if(gain>=2)return'occasion';
 return'position'}
// Regroupement affiché : les trois façons de perdre une pièce comptent ensemble.
export const GROUPE = { menace_ignoree: 'pieces', piece_mal_posee: 'pieces', piece_decouverte: 'pieces', tactique: 'tactique', mat: 'mat', occasion: 'occasion', position: 'position' };
export const CONSEIL = {
  pieces: { titre: 'Pièces laissées en prise', blancs: ['Gambit dame, installation simple', 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3'], noirs: ['Caro-Kann', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6'] },
  tactique: { titre: 'Tactiques non vues (fourchettes, échecs, clouages)', blancs: ['Système de Londres', 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3'], noirs: ['Caro-Kann', 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5'] },
  mat: { titre: 'Mats non vus contre ton roi', blancs: ['Système de Londres', 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3'], noirs: ['Défense classique 1…e5, petit roque rapide', 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 O-O'] },
  occasion: { titre: 'Occasions manquées', blancs: ['Partie italienne', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3'], noirs: ['Défense classique 1…e5', 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5'] },
};
// erreurs : [{ cat }] des parties récentes ; precedent : groupe déjà conseillé. « position » reste hors classement (catégorie fourre-tout).
export function conseil(erreurs, precedent) {
  const n = {}; for (const { cat } of erreurs) { const g = GROUPE[cat]; if (CONSEIL[g]) n[g] = (n[g] || 0) + 1; }
  const [top] = Object.entries(n).sort((a, b) => b[1] - a[1]); if (!top) return null;
  const garde = precedent && n[precedent] && top[1] < 1.2 * n[precedent] ? precedent : top[0];
  return { groupe: garde, n: n[garde], total: erreurs.length, compte: n, ...CONSEIL[garde] };
}
export const POURQUOI = {
  pieces: 'Dans ces ouvertures, tes pièces sortent une par une et des pions les défendent : elles traînent moins sans protection.',
  tactique: 'Le centre reste solide et peu de lignes s\'ouvrent tôt : tu as moins de coups tactiques à surveiller en début de partie.',
  mat: 'Tu roques vite et un cavalier garde ton roi : les attaques de mat arrivent plus tard.',
  occasion: 'Le jeu est ouvert et les combinaisons arrivent souvent : tu t\'entraînes à repérer les coups gagnants.',
};
export const CONTRE_D4 = ['Défense slave', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5'];
export const NOMS = { pieces: 'Pièces laissées en prise', tactique: 'Tactiques non vues', mat: 'Mats non vus contre ton roi', occasion: 'Occasions manquées', position: 'Autres erreurs de position' };
