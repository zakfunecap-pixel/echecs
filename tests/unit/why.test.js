// « Pourquoi ce coup ? » : avec un faux moteur, sur des positions inventées.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { explainWhy } from '../../src/chess/why.js';

const analyser = (known) => async (fen) => {
  const key = Object.keys(known).find((start) => fen.startsWith(start));
  assert.ok(key, `position inattendue : ${fen}`);
  return { best: known[key].pv[0], ...known[key] };
};
const text = (steps) => steps.map((step) => `${step.title} : ${step.text}`).join('\n');

test('montre le danger, le coup, puis ce que coûte le coup essayé', async () => {
  // La tour noire attaque le cavalier d4, que rien ne protège.
  const fen = '3r2k1/5ppp/8/8/3N4/8/5PPP/6K1 w - - 0 1';
  const steps = await explainWhy({
    fen,
    tried: 'h2h3',
    analyse: analyser({
      '3r2k1/5ppp/8/8/3N4/8/5PPP/6K1 w': { cp: -250, pv: ['d4f3', 'g8f8', 'g1f1'] },
      '3r2k1/5ppp/8/8/3N4/8/5PPP/6K1 b': { cp: -650, pv: ['d8d4', 'g1h1', 'g8f8', 'h1g1'] },
      '3r2k1/5ppp/8/8/3N4/7P/5PP1/6K1 b': { cp: -650, pv: ['d8d4', 'g1h1', 'g8f8', 'h1g1'] },
    }),
  });
  assert.match(text(steps), /danger : Si tu ne fais rien, ton adversaire joue tour prend d4 et il gagne/);
  assert.match(text(steps), /Le bon coup : Cavalier f3/);
  assert.match(text(steps), /Le danger est écarté/);
  assert.match(
    text(steps),
    /Pourquoi ça ne marche pas : .*tour prend le cavalier en d4.* tu perds l'équivalent d'une pièce/,
  );
  assert.doesNotMatch(text(steps), /\b[RDTFC]x?[a-h][1-8]/);
});

test('suit la solution d’un problème jusqu’au mat, sans danger inventé', async () => {
  const steps = await explainWhy({
    fen: '4k3/8/R7/7R/8/8/8/4K3 w - - 1 2',
    moves: ['h5h7', 'e8d8', 'a6a8'],
    idea: 'Idée.',
    analyse: analyser({
      '4k3/8/R7/7R/8/8/8/4K3 w': { mate: 2, pv: ['h5h7', 'e8d8', 'a6a8'] },
      '4k3/8/R7/7R/8/8/8/4K3 b': { cp: 900, pv: ['e8d7', 'h5h7'] },
      'R2k4/7R/8/8/8/8/8/4K3 b': { mate: 1, pv: [] },
    }),
  });
  assert.equal(steps[0].title, 'Le bon coup');
  assert.match(
    text(steps),
    /Tour a8 : échec et mat\.\nRésultat : L'idée : tu forces le mat en 2 coups\. Idée\./,
  );
});
