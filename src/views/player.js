// Choix du joueur : premier lancement, changement de pseudo, partage de l'appli.
import { findPlayer } from '../data/chesscom.js';
import { choosePlayer, knownPlayers, player } from '../data/player.js';
import { $, esc } from '../dom.js';
import { jokesSwitch } from '../fun.js';
import { t } from '../i18n.js';
import { languageButtons } from './language.js';

const isInstalled = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;

/** Rouvre l'appli sur les données de ce joueur. */
function openAs(profile) {
  choosePlayer(profile);
  history.replaceState(null, '', location.pathname);
  location.reload();
}

/** Ouvre la fenêtre du pseudo. Sans joueur choisi, elle ne peut pas être fermée. */
export function askPlayer() {
  const others = knownPlayers().filter((name) => name.toLowerCase() !== player().toLowerCase());
  $('whoKnown').innerHTML = others
    .map((name) => `<button type="button" data-name="${esc(name)}">${esc(name)}</button>`)
    .join('');
  // Premier lancement : la langue et les piques se choisissent avant d'entrer. Ensuite, c'est à l'accueil.
  $('whoLanguage').innerHTML = player() ? '' : languageButtons();
  $('whoJokes').innerHTML = player() ? '' : jokesSwitch();
  $('whoClose').hidden = !player();
  $('whoInstall').hidden = Boolean(isInstalled() || player());
  $('whoMsg').textContent = '';
  $('whoName').value = '';
  $('who').hidden = false;
  if (player()) $('whoName').focus();
}

async function submit(event) {
  event.preventDefault();
  const name = $('whoName').value.trim().replace(/^@/, '');
  if (!/^[\w-]{2,40}$/.test(name)) {
    $('whoMsg').textContent = t`Écris ton pseudo chess.com, sans espace ni accent.`;
    return;
  }
  $('whoGo').disabled = true;
  $('whoMsg').textContent = t`Je te cherche sur chess.com…`;
  try {
    const profile = await findPlayer(name);
    if (profile) {
      openAs(profile);
      return;
    }
    $('whoMsg').textContent = t`Je ne trouve pas « ${name} » sur chess.com. Vérifie l’orthographe.`;
  } catch (error) {
    $('whoMsg').textContent = error.message;
  }
  $('whoGo').disabled = false;
}

/** Ouvre le menu de partage du téléphone, ou copie l'adresse. @returns {Promise<boolean>} true si copiée */
export async function shareApp() {
  const url = new URL('./', document.baseURI).href;
  if (navigator.share) {
    await navigator.share({ title: t`Échecs`, url }).catch(() => {}); // partage annulé
    return false;
  }
  await navigator.clipboard.writeText(url);
  return true;
}

export function initPlayerDialog() {
  $('user').onclick = askPlayer;
  $('whoForm').onsubmit = submit;
  $('whoClose').onclick = () => ($('who').hidden = true);
  $('whoKnown').onclick = (event) => {
    const { name } = event.target.closest('button')?.dataset || {};
    if (name) openAs({ name });
  };
}
