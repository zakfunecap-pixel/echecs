// Ambiance : piques en darija marocaine et petits sons. Tout se coupe d'un geste, sans rien changer d'autre.
//
// Une pique s'affiche quelques secondes par-dessus le titre : elle ne cache ni l'échiquier ni l'explication.
// Les sons sont fabriqués par le téléphone : aucun fichier à télécharger, ils marchent hors ligne.
//
// Gardé dans localStorage : ambiance  { jokes, sounds }
import { isOwner } from './data/player.js';
import { $ } from './dom.js';
import { isArabic, t } from './i18n.js';

/** ms : le temps de lire et de sourire, un peu plus pour une longue réplique. */
const shownFor = (text) => 2800 + 50 * text.length;
const ANGRY = 3; // fautes d'affilée avant de se fâcher vraiment
const VOLUME = 0.16;

/**
 * Répliques selon ce qui se passe : [lettres latines (3 pour ع, 7 pour ح), lettres arabes]. Traduction en face.
 * On se moque du coup et du joueur, comme entre copains : jamais de la famille, de l'origine ou de la religion.
 */
export const LINES = {
  mistake: [
    ['Ma cheftihach, a l’hmar ?', 'ما شفتيهاش آ الحمار؟'], // tu l'as pas vu, espèce d'âne ?
    ['Fin kanou 3inik ?', 'فين كانو عينيك؟'], // ils étaient où, tes yeux ?
    ['Wach na3ess nta ?', 'واش ناعس نتا؟'], // tu dors ou quoi ?
    ['La la la, machi hadi !', 'لا لا لا، ماشي هادي!'], // non non non, pas celui-là !
    ['Chnou hadchi, a sahbi ?', 'شنو هادشي آ صاحبي؟'], // c'est quoi ça, mon pote ?
    ['3awed chouf mezyan !', 'عاود شوف مزيان!'], // regarde encore, et bien !
    ['Wa fiq, a sahbi !', 'وا فيق آ صاحبي!'], // réveille-toi, mon pote !
    ['Dmagh dial djaja !', 'دماغ ديال الدجاجة!'], // cervelle de poule !
    ['A l’bghel, fekker chwiya !', 'آ البغل، فكّر شوية!'], // espèce de mulet, réfléchis un peu !
    ['Khdem b 3eqlek, a l’mkellekh !', 'خدم بعقلك آ المكلّخ!'], // sers-toi de ta tête, abruti !
    ['Katl3eb b rejlik ?', 'كتلعب برجليك؟'], // tu joues avec tes pieds ?
    ['A l’kanbou, fiq m3aya !', 'آ الكانبو، فيق معايا!'], // gros naïf, réveille-toi !
    ['Rassek khawi bhal t’tbel !', 'راسك خاوي بحال الطبل!'], // ta tête est vide comme un tambour !
    ['Hadi l3ba wla moussiba ?', 'هادي لعبة ولا مصيبة؟'], // c'est un coup, ou une catastrophe ?
    ['Dmaghek f congé, a l’me3gaz ?', 'دماغك فالكونجي آ المعكاز؟'], // ton cerveau est en congé, feignasse ?
    ['Hchemt f blasstek, a sahbi !', 'حشمت فبلاصتك آ صاحبي!'], // j'ai honte à ta place, mon pote !
    ['Hadchi dial l’mkellkhin !', 'هادشي ديال المكلّخين!'], // ça, c'est un truc d'abrutis !
    ['Khassek nddader, machi chetranj !', 'خاصك نضاضر، ماشي شطرنج!'], // il te faut des lunettes, pas des échecs !
    ['Fqesstini, a l’bared !', 'فقصتيني آ البارد!'], // tu m'énerves, espèce de mollasson !
  ],
  blunder: [
    ['Nari nari nari !', 'ناري ناري ناري!'], // oh là là là là !
    ['A l’hmar, 3titiha lih fabor !', 'آ الحمار، عطيتيها ليه فابور!'], // l'âne, tu la lui as donnée gratis !
    ['Hchouma 3lik, a sahbi !', 'حشومة عليك آ صاحبي!'], // honte à toi, mon pote !
    ['Wili wili, chnou derti ?', 'ويلي ويلي، شنو درتي؟'], // oh là là, qu'est-ce que tu as fait ?
    ['Hta l’hmar ma ydirhach !', 'حتى الحمار ما يديرهاش!'], // même un âne ne ferait pas ça !
    ['Nta moussiba, a sahbi !', 'نتا مصيبة آ صاحبي!'], // tu es une catastrophe, mon pote !
    ['A l’mkellekh, fin l’3qel ?', 'آ المكلّخ، فين العقل؟'], // abruti, il est où ton cerveau ?
    ['L’qerd kayl3eb hsen mennek !', 'القرد كيلعب حسن منك!'], // le singe joue mieux que toi !
    ['Sir tbi3 zerri3a, hsen lik !', 'سير تبيع الزريعة، حسن ليك!'], // va vendre des graines, ça vaudra mieux !
    ['Rak bghel b chhada !', 'راك بغل بالشهادة!'], // tu es un mulet diplômé !
    ['Jeddati katl3eb hsen mennek !', 'جداتي كتلعب حسن منك!'], // ma grand-mère joue mieux que toi !
    ['Safi, mchat lik !', 'صافي، مشات ليك!'], // c'est bon, elle est partie !
    ['Nta soltan l’mkellkhin !', 'نتا سلطان المكلّخين!'], // tu es le sultan des abrutis !
    ['Ga3 l’hmir kaydehkou 3lik !', 'كاع الحمير كيضحكو عليك!'], // tous les ânes se moquent de toi !
    ['Zbel ! Rmi had l3ba f t’tarro !', 'زبل! رمي هاد اللعبة فالطارو!'], // ordure ! jette-moi ce coup à la poubelle !
    ['3eqlek mcha w ma rje3ch !', 'عقلك مشا وما رجعش!'], // ton cerveau est parti, et il n'est pas revenu !
    ['Ila bghiti tkhser, ghir goulha !', 'إلا بغيتي تخسر، غير قولها!'], // si tu veux perdre, dis-le !
    ['Jme3 qchek w sir f halek !', 'جمع قشك وسير فحالك!'], // ramasse tes affaires et rentre chez toi !
    ['Sir tl3eb l’parchi, a l’bghel !', 'سير تلعب البارتشي آ البغل!'], // va jouer aux petits chevaux, mulet !
    ['Nod, khelli l’mech yl3eb f blasstek !', 'نوض، خلّي المش يلعب فبلاصتك!'], // lève-toi, laisse le chat jouer à ta place !
    ['Hadi jarima, khassek l’hebs !', 'هادي جريمة، خاصك الحبس!'], // ça, c'est un crime, tu mérites la prison !
    ['Tfou 3la l3ba, a l’hmar !', 'تفو على لعبة آ الحمار!'], // pouah, quel coup, espèce d'âne !
  ],
  // Trois fautes d'affilée
  again: [
    ['Tlata d l’ghaltat, a l’hmar l’kbir !', 'تلاتة د الغلطات آ الحمار الكبير!'], // trois fautes, espèce de gros âne !
    ['Wach bl3ani, wla hadchi tabi3i ?', 'واش بالعاني، ولا هادشي طبيعي؟'], // tu le fais exprès, ou c'est naturel ?
    ['L’hmir dayrin 3lik ijtima3 !', 'الحمير دايرين عليك اجتماع!'], // les ânes sont en réunion à ton sujet !
    ['Ghadi n3eyyet l l’bompiya !', 'غادي نعيّط للبومبية!'], // j'appelle les pompiers !
    ['Sedd l’appli w sir tn3ess !', 'سدّ التطبيق وسير تنعس!'], // ferme l'appli et va dormir !
    ['Ana telfoun w kan3ref hsen mennek !', 'أنا تلفون وكنعرف حسن منك!'], // je suis un téléphone, et je joue mieux que toi !
  ],
  good: [
    ['Tbarkellah 3lik !', 'تبارك الله عليك!'], // bravo à toi !
    ['Wa3er, a sahbi !', 'واعر آ صاحبي!'], // trop fort, mon pote !
    ['Nadi canadi !', 'ناضي كنادي!'], // nickel !
    ['Hakka nbghik !', 'هاكا نبغيك!'], // voilà comme je t'aime !
    ['Zwina hadi !', 'زوينة هادي!'], // il est beau, celui-là !
    ['Safi, fiqti !', 'صافي، فقتي!'], // ça y est, tu es réveillé !
    ['Nta ma3llem !', 'نتا معلّم!'], // tu es un maître !
    ['Hadi dial l’kbar !', 'هادي ديال الكبار!'], // ça, c'est un coup de grand !
    ['L’hmar wella 3abqari !', 'الحمار ولّى عبقري!'], // l'âne est devenu un génie !
    ['Chwitih, a l’wahch !', 'شويتيه آ الوحش!'], // tu l'as grillé, le monstre !
    ['Bl3ani, wla ghir zher ?', 'بالعاني، ولا غير زهر؟'], // c'était voulu, ou juste un coup de bol ?
    ['Fin kenti mkhebbi hadchi ?', 'فين كنتي مخبّي هادشي؟'], // tu le cachais où, ce talent ?
    ['L’mkellekh faq, ya salam !', 'المكلّخ فاق، يا سلام!'], // l'abruti s'est réveillé, magnifique !
  ],
  rival: [
    ['Daba howa l’hmar !', 'دابا هو الحمار!'], // maintenant, l'âne, c'est lui !
    ['Hta howa ma chaf walou !', 'حتى هو ما شاف والو!'], // lui non plus n'a rien vu !
    ['3taha lik fabor !', 'عطاها ليك فابور!'], // il te l'a donnée gratis !
    ['Howa bghel kter mennek !', 'هو بغل كتر منك!'], // il est encore plus mulet que toi !
    ['Chouf had l’mkellekh, kolih !', 'شوف هاد المكلّخ، كولو!'], // regarde-moi cet abruti, mange-le !
    ['Rah na3ess, hezz lih kolchi !', 'راه ناعس، هزّ ليه كلشي!'], // il dort, prends-lui tout !
    ['Hdiya ! Ma tkounch hmar bhalou !', 'هدية! ما تكونش حمار بحالو!'], // un cadeau ! ne fais pas l'âne comme lui !
  ],
  help: [
    ['Wa l’ghechchach !', 'وا الغشّاش!'], // tricheur !
    ['Kanchoufek, kat ghech !', 'كنشوفك، كتغش!'], // je te vois, tu triches !
    ['3yiti deghya, a l’me3gaz !', 'عييتي دغيا آ المعكاز!'], // déjà fatigué, feignant !
    ['Hak, a l’me3gaz, kolchi wajed !', 'هاك آ المعكاز، كلشي واجد!'], // tiens, feignant, tout est prêt !
    ['Dmaghek sdda, a sahbi !', 'دماغك صدّا آ صاحبي!'], // ton cerveau a rouillé, mon pote !
  ],
  win: [
    ['Rbehti ! Tbarkellah 3lik !', 'ربحتي! تبارك الله عليك!'], // tu as gagné ! bravo à toi !
    ['L’ordi ghadi ybki !', 'البيسي غادي يبكي!'], // l'ordi va pleurer !
    ['Nta howa l’ma3llem !', 'نتا هو المعلّم!'], // c'est toi le patron !
    ['Klitih, a l’wahch !', 'كليتيه آ الوحش!'], // tu l'as mangé, le monstre !
    ['Msehti bih l’ard !', 'مسحتي بيه الأرض!'], // tu as essuyé le sol avec lui !
    ['Sifettih yn3ess !', 'صيفطتيه ينعس!'], // tu l'as envoyé au lit !
  ],
  loss: [
    ['Klak l’ordi, a meskin !', 'كلاك البيسي آ مسكين!'], // l'ordi t'a mangé, mon pauvre !
    ['Khserti… yallah, 3awed !', 'خسرتي… يالله عاود!'], // tu as perdu… allez, recommence !
    ['Sir tn3ess, ghedda n3awdou !', 'سير تنعس، غدا نعاودو!'], // va dormir, on recommence demain !
    ['L’ordi kaydhek 3lik !', 'البيسي كيضحك عليك!'], // l'ordi se moque de toi !
    ['Mseh bik l’ard, a meskin !', 'مسح بيك الأرض آ مسكين!'], // il a essuyé le sol avec toi, mon pauvre !
    ['Rje3 l l’parchi, hsen lik !', 'رجع للبارتشي، حسن ليك!'], // retourne aux petits chevaux, ça vaudra mieux !
    ['Ha l’khasser ! Yallah, 3awed !', 'ها الخاسر! يالله عاود!'], // voilà le perdant ! allez, recommence !
  ],
  draw: [
    ['La rbeh la khsara !', 'لا ربح لا خسارة!'], // ni gain ni perte !
    ['Jouj d l’hmir, bhal bhal !', 'جوج د الحمير، بحال بحال!'], // deux ânes, aussi forts l'un que l'autre !
  ],
  perfect: [
    ['Kamlin ! Nta wa3er !', 'كاملين! نتا واعر!'], // tous ! tu es trop fort !
    ['Hta ghalta ! Tbarkellah !', 'حتى غلطة! تبارك الله!'], // aucune faute ! bravo !
    ['Ch3elti l’3afya, a l’wahch !', 'شعلتي العافية آ الوحش!'], // tu as mis le feu, le monstre !
  ],
  record: [
    ['Record ! Nta wahch !', 'رقم قياسي! نتا وحش!'], // record ! tu es un monstre !
    ['Hta wahed ma yqedd 3lik !', 'حتى واحد ما يقدّ عليك!'], // personne ne peut te suivre !
  ],
  on: [['Ana hna, a sahbi !', 'أنا هنا آ صاحبي!']], // je suis là, mon pote !
  off: [['Safi, ghadi nskout.', 'صافي، غادي نسكت.']], // d'accord, je me tais.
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
  // Le bois d'une pièce qu'on pose ; plus sec pour une prise, plus clair pour un échec.
  move: [[0, 0.05, 240, 110, 'triangle']],
  capture: [
    [0, 0.04, 520, 180, 'square'],
    [0.045, 0.06, 260, 100, 'triangle'],
  ],
  check: [
    [0, 0.05, 260, 130, 'triangle'],
    [0.07, 0.12, 740, 700, 'triangle'],
  ],
  tick: DING,
  good: DING,
  on: DING,
  mistake: [
    [0, 0.16, 330, 300, 'sawtooth'],
    [0.18, 0.34, 247, 185, 'sawtooth'],
  ],
  blunder: HEE_HAW,
  again: HEE_HAW,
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
  // Le propriétaire l'a demandé, pour lui et pour ses amis qui choisissent l'arabe. Un autre ami ne s'attend pas
  // à se faire traiter d'âne : pour lui, c'est à activer.
  const byDefault = isOwner() || isArabic;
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

/** Le réglage des piques, montré aussi au premier lancement. */
export const jokesSwitch = () =>
  switchButton(
    'jokes',
    t`Piques en darija`,
    t`Un mot pour rire quand tu te trompes, ou quand tu joues bien.`,
  );

/** Les deux réglages, pour l'accueil. */
export const funCard = () => `
  <h2>${t`Ambiance`}</h2>
  ${jokesSwitch()}
  ${switchButton('sounds', t`Sons`, t`Coups, erreurs, victoires.`)}`;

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
  bubble.textContent = line[isArabic ? 1 : 0];
  bubble.hidden = true;
  void bubble.offsetWidth; // relance l'animation si une pique était déjà affichée
  bubble.hidden = false;
  clearTimeout(hiding);
  hiding = setTimeout(() => (bubble.hidden = true), shownFor(line[0]));
}

/** Fait disparaître la pique affichée, et le son en cours. */
export function hush() {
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

/** @param {boolean} [isBrief] bruit d'une pièce : il se joue par-dessus le reste, sans rien couper */
function play(kind, isBrief = false) {
  if (audio?.state !== 'running' || !SOUNDS[kind]) return;
  const filter = audio.createBiquadFilter(); // adoucit les notes les plus rêches
  filter.type = 'lowpass';
  filter.frequency.value = 1800;
  filter.connect(audio.destination);
  if (!isBrief) {
    output?.disconnect();
    output = filter;
  }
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
    note.connect(volume).connect(filter);
    note.start(at);
    note.stop(at + length);
  }
}

/**
 * Réagit à ce qui vient de se passer, selon les réglages.
 * @param {keyof typeof SOUNDS} kind « tick » n'a qu'un son
 */
export function react(kind) {
  if (settings().jokes) say(kind);
  if (settings().sounds) play(kind);
}

/** Bruit d'une pièce posée, à chaque coup vu sur un échiquier (voir board.js). */
export function moveSound({ san = '' }) {
  if (settings().sounds) play(/[+#]/.test(san) ? 'check' : san.includes('x') ? 'capture' : 'move', true);
}

let inARow = 0; // fautes d'affilée

/** Réagit à la note d'un coup (voir gradeMove). Un coup correct ne dit rien. */
export function reactToGrade(kind) {
  const isFault = kind === 'mistake' || kind === 'blunder';
  inARow = isFault ? inARow + 1 : 0;
  if (isFault) react(inARow % ANGRY ? kind : 'again');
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
