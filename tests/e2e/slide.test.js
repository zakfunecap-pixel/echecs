// Les coups joués par l'appli se voient : la pièce traverse l'échiquier, même si l'écran se redessine en route.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openApp } from './helpers.js';

/** Suit les pièces d'un échiquier image par image : le temps, et la distance à la case d'arrivée (en cases). */
const watch = (page, board) =>
  page.evaluate((selector) => {
    const element = document.querySelector(selector);
    window.trail = [];
    const look = () => {
      const size = element.offsetWidth / 8;
      const far = [...element.querySelectorAll('[data-s] > svg')].map((piece) => {
        const [now, home] = [piece.getBoundingClientRect(), piece.parentElement.getBoundingClientRect()];
        const middle = (box) => [box.x + box.width / 2, box.y + box.height / 2];
        const [[x1, y1], [x2, y2]] = [middle(now), middle(home)];
        return Math.hypot(x1 - x2, y1 - y2) / size;
      });
      window.trail.push([performance.now(), Math.max(0, ...far)]);
      requestAnimationFrame(look);
    };
    look();
  }, board);

/** Trajets vus : durée en ms, et plus grand saut d'une image à l'autre pendant le trajet. */
async function trips(page) {
  const trail = await page.evaluate(() => window.trail);
  const found = [];
  let current = null;
  for (const [time, far] of trail) {
    if (far < 0.02) current = null;
    else if (!current || far > current.far + 0.3)
      found.push((current = { start: time, time, far, from: far }));
    else Object.assign(current, { time, far });
  }
  return found.map(({ start, time, from, far }) => ({ duration: time - start, from, left: far }));
}

for (const reducedMotion of ['no-preference', 'reduce']) {
  test(`« Meilleur coup » : la pièce glisse jusqu'au bout, puis l'adversaire répond (${reducedMotion})`, async () => {
    const app = await openApp({ problems: null });
    const { page } = app;
    await page.emulateMedia({ reducedMotion });
    await app.go('libre');
    await page.click('#page [data-act=b-computer]');
    await page.waitForTimeout(1500);
    await watch(page, '#page .bd');
    await page.getByRole('button', { name: 'Meilleur coup' }).click();
    await page.waitForTimeout(4000);
    const seen = await trips(page);
    assert.ok(seen.length === 2, `le coup demandé, puis la réponse : ${JSON.stringify(seen)}`);
    for (const { duration, from, left } of seen) {
      assert.ok(from > 0.9, `elle part de loin : ${from}`);
      assert.ok(duration > 700, `assez lente pour être suivie : ${duration} ms`);
      assert.ok(left < 0.35, `sans sauter la fin : ${left}`);
    }
    assert.deepEqual(app.errors, []);
    await app.close();
  });
}
