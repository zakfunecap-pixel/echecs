// Trophées : ce qui se gagne en travaillant. Rien n'est enregistré ici, tout se déduit de ce qui est déjà gardé.
import { t } from '../i18n.js';
import { trainingGames } from '../state.js';
import { bestStreak, experience, totalDone } from './activity.js';
import { knownCount } from './progress.js';
import { skillLevel, SKILL_NAME } from './skills.js';
import { storage } from './storage.js';

/** `goals` : une médaille de bronze, d'argent puis d'or. */
export async function trophies() {
  const problems = (await storage.get('problemes')) || {};
  const rush = (await storage.get('eclair')) || {};
  const games = (await storage.get('jeux')) || {};
  const won = [...trainingGames.values()].filter(({ outcome }) => outcome === 'win');
  const levels = Object.values(problems.path || {});
  const stars = Object.keys(SKILL_NAME).reduce((sum, skill) => sum + skillLevel(skill).stars, 0);
  const list = [
    {
      icon: 'bolt',
      name: t`Régulier`,
      text: t`Jours d’affilée avec au moins un exercice`,
      value: bestStreak(),
      goals: [3, 7, 30],
    },
    {
      icon: 'check',
      name: t`Travailleur`,
      text: t`Exercices faits en tout`,
      value: totalDone(),
      goals: [50, 300, 1000],
    },
    {
      icon: 'star',
      name: t`Correcteur`,
      text: t`Étoiles gagnées sur tes propres failles`,
      value: stars,
      goals: [1, 5, 12],
    },
    {
      icon: 'puzzle',
      name: t`Chasseur de problèmes`,
      text: t`Problèmes réussis`,
      value: problems.solved || 0,
      goals: [25, 150, 500],
    },
    {
      icon: 'target',
      name: t`Sans faute`,
      text: t`Problèmes réussis d’affilée`,
      value: problems.bestStreak || 0,
      goals: [5, 12, 25],
    },
    {
      icon: 'path',
      name: t`Explorateur`,
      text: t`Étapes du parcours franchies`,
      value: levels.length,
      goals: [3, 12, 36],
    },
    {
      icon: 'clock',
      name: t`Éclair`,
      text: t`Tactiques trouvées en trois minutes`,
      value: rush.best || 0,
      goals: [8, 18, 30],
    },
    {
      icon: 'heart',
      name: t`Survivant`,
      text: t`Problèmes d’affilée en survie`,
      value: rush.survival?.best || 0,
      goals: [5, 12, 25],
    },
    {
      icon: 'robot',
      name: t`Tombeur d’ordinateur`,
      text: t`Parties gagnées contre l’ordinateur`,
      value: won.length,
      goals: [1, 10, 50],
    },
    {
      icon: 'crown',
      name: t`Collectionneur`,
      text: t`Personnages battus`,
      value: new Set(won.map(({ rival }) => rival).filter(Boolean)).size,
      goals: [1, 4, 8],
    },
    {
      icon: 'hunt',
      name: t`Œil de lynx`,
      text: t`Record à « Pièces en prise »`,
      value: games.prise?.best || 0,
      goals: [5, 12, 20],
    },
    {
      icon: 'grid',
      name: t`Boussole`,
      text: t`Record à « Les cases »`,
      value: games.cases?.best || 0,
      goals: [10, 20, 35],
    },
    {
      icon: 'memory',
      name: t`Mémoire d’éléphant`,
      text: t`Record à « Mémoire »`,
      value: games.memoire?.best || 0,
      goals: [3, 6, 10],
    },
    {
      icon: 'star',
      name: t`Dompteur`,
      text: t`Étapes finies à « Chasse aux étoiles »`,
      value: games.etoiles?.best || 0,
      goals: [5, 15, 30],
    },
    {
      icon: 'book',
      name: t`Dans la légende`,
      text: t`Parties célèbres rejouées`,
      value: Object.keys(games.legende?.done || {}).length,
      goals: [1, 5, 10],
    },
    {
      icon: 'flag',
      name: t`Répertoire`,
      text: t`Variantes d’ouverture sues`,
      value: knownCount('ouv/'),
      goals: [1, 6, 15],
    },
  ];
  return list.map((trophy) => ({
    ...trophy,
    medal: trophy.goals.filter((goal) => trophy.value >= goal).length,
  }));
}

export { experience };
