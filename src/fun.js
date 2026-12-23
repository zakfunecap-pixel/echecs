// Ambiance : piques en darija marocaine et petits sons. Tout se coupe d'un geste, sans rien changer d'autre.
//
// Une pique s'affiche quelques secondes par-dessus le titre : elle ne cache ni l'échiquier ni l'explication.
// Les sons sont fabriqués par le téléphone : aucun fichier à télécharger, ils marchent hors ligne.
//
// Gardé dans localStorage : ambiance  { jokes, sounds }
import { isOwner } from './data/player.js';
import { $ } from './dom.js';

const SHOWN_FOR = 3600; // ms : le temps de lire et de sourire
const VOLUME = 0.16;

/** Répliques selon ce qui se passe. Lettres latines : 3 pour ع. Traduction en face. */
export const LINES = {
  mistake: [
    'Ma cheftihach, a l’hmar ?', // tu l'as pas vu, espèce d'âne ?
    'Fin kanou 3inik ?', // ils étaient où, tes yeux ?
    'Wach na3ess nta ?', // tu dors ou quoi ?
    'La la la, machi hadi !', // non non non, pas celui-là !
    'Chnou hadchi, a sahbi ?', // c'est quoi ça, mon pote ?
    '3awed chouf mezyan !', // regarde encore, et bien !
    'Ghir b chwiya, a khouya !', // doucement, mon frère !
    'Wa fiq, a sahbi !', // réveille-toi, mon pote !
  ],
  blunder: [
    'Nari nari nari !', // oh là là là là !
    'A l’hmar, 3titiha lih fabor !', // espèce d'âne, tu la lui as donnée gratis !
    'Hchouma 3lik, a sahbi !', // honte à toi, mon pote !
    'Wili wili, chnou derti ?', // oh là là, qu'est-ce que tu as fait ?
    'Ma cheftihach ? Wa l’hmar !', // tu l'as pas vu ? quel âne !
    'Safi, mchat lik !', // c'est bon, elle est partie !
    'Hta l’hmar ma ydirhach !', // même un âne ne ferait pas ça !
  ],
  good: [
    'Tbarkellah 3lik !', // bravo à toi !
    'Wa3er, a sahbi !', // trop fort, mon pote !
    'Nadi canadi !', // nickel !
    'Hakka nbghik !', // voilà comme je t'aime !
    'Zwina hadi !', // il est beau, celui-là !
    'Safi, fiqti !', // ça y est, tu es réveillé !
    'Nta ma3llem !', // tu es un maître !
  ],
  rival: [
    'Daba howa l’hmar !', // maintenant, l'âne, c'est lui !
    'Hta howa ma chaf walou !', // lui non plus n'a rien vu !
    '3taha lik fabor !', // il te l'a donnée gratis !
  ],
  help: [
    'Wa l’ghechchach !', // tricheur !
    'Kanchoufek, kat ghech !', // je te vois, tu triches !
  ],
  win: [
    'Rbehti ! Tbarkellah 3lik !', // tu as gagné ! bravo à toi !
    'L’ordi ghadi ybki !', // l'ordi va pleurer !
    'Nta howa l’ma3llem !', // c'est toi le patron !
  ],
  loss: [
    'Klak l’ordi, a meskin !', // l'ordi t'a mangé, mon pauvre !
    'Khserti… yallah, 3awed !', // tu as perdu… allez, recommence !
    'Sir tn3ess, ghedda n3awdou !', // va dormir, on recommence demain !
  ],
  draw: ['La rbeh la khsara !'], // ni gain ni perte !
  perfect: ['Kamlin ! Nta wa3er !', 'Hta ghalta ! Tbarkellah !'], // tous ! tu es trop fort / aucune faute ! bravo
  record: ['Record ! Nta wahch !'], // record ! tu es un monstre !
  on: ['Ana hna, a sahbi !'], // je suis là, mon pote !
  off: ['Safi, ghadi nskout.'], // d'accord, je me tais.
};

/** Notes de chaque son : [début, durée, fréquence, fréquence d'arrivée, forme d'onde]. */
const HEE_HAW = [
  [0, 0.16, 620, 880, 'sawtooth'],
  [0.17, 0.3, 270, 170, 'sawtooth'],
  [0.52, 0.16, 640, 900, 'sawtooth'],
  [0.69, 0.4, 260, 150, 'sawtooth'],
];
const FANFARE = [
  [0, 0.12, 523, 523, 'triangle'],
  [0.12, 0.12, 659, 659, 'triangle'],
  [0.24, 0.12, 784, 784, 'triangle'],
  [0.36, 0.4, 1047, 1047, 'triangle'],
];
const DING = [
  [0, 0.09, 660, 660, 'triangle'],
  [0.09, 0.2, 990, 990, 'triangle'],
];
const SOUNDS = {
  move: [[0, 0.05, 240, 110, 'triangle']],
  tick: DING,
  good: DING,
  on: DING,
  mistake: [
    [0, 0.16, 330, 300, 'sawtooth'],
    [0.18, 0.34, 247, 185, 'sawtooth'],
  ],
  blunder: HEE_HAW,
  rival: HEE_HAW,
  help: [[0, 0.3, 500, 250, 'triangle']],
  win: FANFARE,
  perfect: FANFARE,
  record: FANFARE,
  loss: [
    [0, 0.26, 294, 290, 'sawtooth'],
    [0.28, 0.26, 277, 273, 'sawtooth'],
    [0.56, 0.26, 262, 258, 'sawtooth'],
    [0.84, 0.7, 247, 196, 'sawtooth'],
  ],
  draw: [
    [0, 0.14, 392, 392, 'triangle'],
    [0.18, 0.2, 392, 392, 'triangle'],
  ],
};

// ---------- Réglage ----------

let choice = null; // { jokes, sounds }

function settings() {
  if (choice) return choice;
  // Le propriétaire l'a demandé. Un ami à qui il partage l'appli ne s'attend pas à se faire traiter d'âne.
  const byDefault = isOwner();
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem('ambiance'));
  } catch {
    // stockage refusé, ou valeur abîmée
  }
  choice = { jokes: byDefault, sounds: byDefault, ...saved };
  return choice;
}

/** Y a-t-il des piques ou des sons ? */
export const isFun = () => settings().jokes || settings().sounds;

/** @param {'all'|'jokes'|'sounds'} what */
function toggle(what) {
  const { jokes, sounds } = settings();
  if (what === 'all') choice = { jokes: !isFun(), sounds: !(jokes || sounds) };
  else choice = { jokes, sounds, [what]: !settings()[what] };
  try {
    localStorage.setItem('ambiance', JSON.stringify(choice));
  } catch {
    // stockage refusé : le réglage tient jusqu'à la fermeture
  }
  showSettings();
  if (!isFun()) {
    hush();
    if (what === 'all') say('off');
  } else if (what === 'all' || choice[what]) react('on');
}

function showSettings() {
  $('fun').setAttribute('aria-pressed', isFun());
  for (const button of document.querySelectorAll('[role=switch][data-fun]'))
    button.setAttribute('aria-checked', settings()[button.dataset.fun]);
}

const switchButton = (what, title, text) => `
  <button class="switch" role="switch" data-fun="${what}" aria-checked="${settings()[what]}">
    <span><strong>${title}</strong><small>${text}</small></span>
    <i aria-hidden="true"></i>
  </button>`;

/** Les deux réglages, pour l'accueil. */
export const funCard = () => `
  <h2>Ambiance</h2>
  ${switchButton('jokes', 'Piques en darija', 'Un mot pour rire quand tu te trompes, ou quand tu joues bien.')}
  ${switchButton('sounds', 'Sons', 'Coups, erreurs, victoires.')}`;

// ---------- Réactions ----------

const previous = {}; // dernière réplique de chaque sorte, pour ne pas la répéter tout de suite
let hiding = 0;

function say(kind) {
  const lines = LINES[kind];
  if (!lines) return;
  const others = lines.length > 1 ? lines.filter((line) => line !== previous[kind]) : lines;
  const line = others[Math.floor(Math.random() * others.length)];
  previous[kind] = line;
  const bubble = $('joke');
  bubble.textContent = line;
  bubble.hidden = true;
  void bubble.offsetWidth; // relance l'animation si une pique était déjà affichée
  bubble.hidden = false;
  clearTimeout(hiding);
  hiding = setTimeout(() => (bubble.hidden = true), SHOWN_FOR);
}

/** Fait disparaître la pique affichée, et le son en cours. */
function hush() {
  $('joke').hidden = true;
  output?.disconnect();
  output = null;
}

let audio = null;
let output = null; // sortie du son en cours : un nouveau son coupe l'ancien

/** iOS n'autorise le son qu'à partir d'un toucher, et le suspend quand on quitte l'appli. */
function wakeAudio() {
  if (!settings().sounds) return;
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Audio) return;
  if (!audio) {
    // Se mélange à la musique en cours au lieu de l'arrêter, et respecte le bouton silencieux.
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    audio = new Audio();
  }
  if (audio.state !== 'running') audio.resume().catch(() => {});
}

function play(kind) {
  if (audio?.state !== 'running' || !SOUNDS[kind]) return;
  output?.disconnect();
  output = audio.createBiquadFilter(); // adoucit les notes les plus rêches
  output.type = 'lowpass';
  output.frequency.value = 1800;
  output.connect(audio.destination);
  for (const [start, length, from, to, wave] of SOUNDS[kind]) {
    const at = audio.currentTime + start;
    const note = audio.createOscillator();
    const volume = audio.createGain();
    note.type = wave;
    note.frequency.setValueAtTime(from, at);
    note.frequency.exponentialRampToValueAtTime(to, at + length);
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(VOLUME, at + 0.01);
    volume.gain.linearRampToValueAtTime(0, at + length);
    note.connect(volume).connect(output);
    note.start(at);
    note.stop(at + length);
  }
}

/**
 * Réagit à ce qui vient de se passer, selon les réglages.
 * @param {keyof typeof SOUNDS} kind « move » et « tick » n'ont qu'un son
 */
export function react(kind) {
  if (settings().jokes) say(kind);
  if (settings().sounds) play(kind);
}

/** Réagit à la note d'un coup (voir gradeMove). Un coup correct ne dit rien. */
export function reactToGrade(kind) {
  if (kind === 'mistake' || kind === 'blunder') react(kind);
  else if (kind === 'best') react('good');
}

export function initFun() {
  for (const event of ['touchend', 'click']) document.addEventListener(event, wakeAudio, true);
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-fun]');
    if (button) toggle(button.dataset.fun);
  });
  showSettings();
}
