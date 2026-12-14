import { test } from '@playwright/test';

const bodies = [
  ['moon', 'The Moon'],
  ['mars', 'Mars'],
  ['mercury', 'Mercury'],
  ['titan', 'Titan'],
  ['europa', 'Europa'],
] as const;

async function fpsNow(page: import('@playwright/test').Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let frames = 0;
        const start = performance.now();
        const loop = (now: number) => {
          frames += 1;
          if (now - start < 1500) requestAnimationFrame(loop);
          else resolve((frames * 1000) / (now - start));
        };
        requestAnimationFrame(loop);
      }),
  );
}

test('capture desktop surfaces and measure fps', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('/');
  console.log('step: loaded');
  await page.getByRole('button', { name: /Skip introduction/i }).click();
  console.log('step: skipped intro');
  for (const [id, name] of bodies) {
    console.log(`step: open ${id}`);
    await page.getByRole('button', { name: 'Open module navigation' }).click();
    const dialog = page.getByRole('dialog', { name: 'COSMOS modules' });
    await dialog.getByRole('button', { name: /Planetary Exploration/ }).click();
    console.log(`step: select ${id}`);
    await page.locator('button', { hasText: name }).first().click();
    if (id === 'mars') {
      await page.locator('button', { hasText: 'BEGIN DESCENT' }).click();
      await page.waitForTimeout(1800);
      await page.screenshot({ path: 'screenshots/v141-landing-mars.png' });
      await page.getByRole('button', { name: 'Skip' }).click();
    } else {
      await page.locator('button', { hasText: 'SKIP TO SURFACE' }).click();
    }
    await page.waitForTimeout(2200);
    console.log(`step: measure ${id}`);
    const fps = await fpsNow(page);
    console.log(`FPS ${id}: ${fps.toFixed(1)}`);
    const hudText = await page.getByText(/FPS \d+/).first().innerText();
    console.log(`HUD ${id}: ${hudText}`);
    await page.screenshot({ path: `screenshots/v141-${id}.png` });

    if (id === 'moon') {
      const board = page.getByRole('button', { name: 'Board rover' });
      await board.waitFor({ state: 'visible', timeout: 15000 });
      await board.click();
      await page.keyboard.down('w');
      await page.waitForTimeout(1200);
      await page.keyboard.up('w');
      await page.screenshot({ path: 'screenshots/v141-rover.png' });
      await page.waitForTimeout(1600);
      await page.getByRole('button', { name: 'Exit rover' }).click();
    }

    await page.getByRole('button', { name: 'Exit', exact: true }).click();
  }
});

test('capture mobile surfaces', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /Skip introduction/i }).click();
  for (const [id, name] of bodies) {
    await page.getByRole('button', { name: 'Open module navigation' }).click();
    const dialog = page.getByRole('dialog', { name: 'COSMOS modules' });
    await dialog.getByRole('button', { name: /Planetary Exploration/ }).click();
    await page.locator('button', { hasText: name }).first().click();
    await page.locator('button', { hasText: 'SKIP TO SURFACE' }).click();
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `screenshots/v141-mobile-${id}.png` });
    await page.getByRole('button', { name: 'Exit', exact: true }).click();
  }
});
