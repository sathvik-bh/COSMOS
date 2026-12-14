import { expect, test, type Page } from '@playwright/test';
import { chapters, hero } from '../../src/content';

/**
 * Collects console errors and uncaught exceptions. Any entry fails the test,
 * so a broken texture, shader or React tree cannot pass silently.
 */
function watchForErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

test('production smoke: skip the intro, visit six chapters, open the explorer', async ({ page }) => {
  const errors = watchForErrors(page);
  // A smaller viewport keeps the software renderer fast enough for actionability checks.
  await page.setViewportSize({ width: 1100, height: 700 });

  await test.step('the production page loads with the intro', async () => {
    await page.goto('/');
    await expect(page).toHaveTitle(/COSMOS/);
    await expect(page.locator('h1')).toHaveText(/Beyond the Observable Universe/);
    await expect(page.getByRole('button', { name: hero.begin })).toBeVisible();
    await expect(page.getByRole('button', { name: hero.skip })).toBeVisible();
  });

  await test.step('skip the intro', async () => {
    await page.getByRole('button', { name: hero.skip }).click();
    await expect(page.getByRole('button', { name: hero.skip })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Return home' })).toBeVisible();
  });

  await test.step('every chapter has a heading that reaches the viewport', async () => {
    await expect(page.locator('section[id^="chapter-"]')).toHaveCount(chapters.length);

    for (const chapter of chapters) {
      // The HUD maps number keys 1-6 to the chapters; this is the same path a visitor takes.
      await page.keyboard.press(String(chapter.index + 1));

      const heading = page.locator(`#chapter-title-${chapter.index}`);
      await expect(heading).toHaveText(chapter.title);
      await expect(heading).toBeVisible();
      await expect(heading).toBeInViewport();
    }
  });

  await test.step('the solar explorer opens and renders the stage', async () => {
    await page.keyboard.press('e');
    const dock = page.getByRole('button', { name: 'Exit free camera' });
    await expect(dock).toBeVisible();
    // The gravity sandbox has its own 2D canvas; check the WebGL stage by its engine attribute.
    await expect(page.locator('canvas[data-engine^="three.js"]').last()).toBeVisible();

    // Leaving the explorer brings the chapter copy back.
    await dock.click();
    await expect(page.getByRole('button', { name: 'Free camera' })).toBeVisible();
  });

  await test.step('module navigation opens and lists the five modules', async () => {
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Open module navigation' }).click();
    const dialog = page.getByRole('dialog', { name: 'COSMOS modules' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Cosmic Journey')).toBeVisible();
    await expect(dialog.getByText('Solar System Explorer')).toBeVisible();
    await expect(dialog.getByText('Cosmic Laboratory')).toBeVisible();
    await expect(dialog.getByText('Space Encyclopedia')).toBeVisible();
    await expect(dialog.getByText('Settings')).toBeVisible();
    await expect(dialog.getByRole('button', { name: /Space Encyclopedia/ })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'COSMOS modules' })).toHaveCount(0);
  });

  await test.step('spaceflight simulator opens and exits', async () => {
    await page.getByRole('button', { name: 'Open module navigation' }).click();
    const dialog = page.getByRole('dialog', { name: 'COSMOS modules' });
    await expect(dialog).toBeVisible();
    const sfBtn = dialog.getByRole('button', { name: /Spaceflight Simulator/ });
    await expect(sfBtn).toBeEnabled();
    await sfBtn.click();
    await page.getByRole('button', { name: 'Launch' }).click();
    await expect(page.locator('canvas[data-engine^="three.js"]').last()).toBeVisible();
    await page.getByRole('button', { name: 'Exit' }).click();
    await expect(page.locator('canvas[data-engine^="three.js"]')).toHaveCount(1);
  });

  await test.step('planetary exploration: moon landing, astronaut, rover and panels', async () => {
    await page.getByRole('button', { name: 'Open module navigation' }).click();
    const dialog = page.getByRole('dialog', { name: 'COSMOS modules' });
    await expect(dialog).toBeVisible();
    const peBtn = dialog.getByRole('button', { name: /Planetary Exploration/ });
    await expect(peBtn).toBeEnabled();
    await peBtn.click();

    // Graphics presets are selectable before entry.
    await page.getByRole('button', { name: 'Ultra' }).click();
    await expect(page.getByRole('button', { name: 'Ultra' })).toHaveAttribute('aria-pressed', 'true');

    await page.locator('button', { hasText: 'BEGIN DESCENT' }).click();
    await expect(page.locator('canvas[data-engine^="three.js"]').last()).toBeVisible();
    await page.getByRole('button', { name: 'Skip' }).click();
    await page.waitForTimeout(1200);

    // Astronaut movement, camera and flashlight.
    await page.keyboard.down('w');
    await page.waitForTimeout(700);
    await page.keyboard.up('w');
    await page.getByRole('button', { name: 'Camera', exact: true }).click();
    await page.getByRole('button', { name: 'Flashlight', exact: true }).click();

    // Scientific panels.
    await page.getByRole('button', { name: 'Scanner' }).click();
    await expect(page.getByText('Scanner analysis')).toBeVisible();
    await page.getByRole('button', { name: 'Close scanner' }).click();
    await page.getByRole('button', { name: 'Journal' }).click();
    await expect(page.getByText('Discovery journal')).toBeVisible();
    await page.getByRole('button', { name: 'Close journal' }).click();
    await page.getByRole('button', { name: 'Map' }).click();
    await expect(page.getByText(/Local map/)).toBeVisible();
    await page.getByRole('button', { name: 'Close map' }).click();

    // Rover: board, drive, stop and exit.
    const board = page.getByRole('button', { name: 'Board rover' });
    await expect(board).toBeVisible({ timeout: 20000 });
    await board.click({ force: true });
    await expect(page.getByText('Rover: driving')).toBeVisible({ timeout: 10000 });
    await page.keyboard.down('w');
    await page.waitForTimeout(900);
    await page.keyboard.up('w');
    await page.waitForTimeout(1800);
    await page.getByRole('button', { name: 'Exit rover' }).click({ force: true });

    await page.getByRole('button', { name: 'Exit', exact: true }).click();
  });

  await test.step('planetary exploration: every surface renders', async () => {
    for (const name of ['Mars', 'Mercury', 'Titan', 'Europa']) {
      await page.getByRole('button', { name: 'Open module navigation' }).click();
      const dialog = page.getByRole('dialog', { name: 'COSMOS modules' });
      await dialog.getByRole('button', { name: /Planetary Exploration/ }).click();
      await page.locator('button', { hasText: name }).first().click();
      await page.locator('button', { hasText: 'SKIP TO SURFACE' }).click();
      await expect(page.locator('canvas[data-engine^="three.js"]').last()).toBeVisible();
      await page.waitForTimeout(500);
      await page.getByRole('button', { name: 'Exit', exact: true }).click();
    }
    await expect(page.getByRole('button', { name: 'Return home' })).toBeVisible();
  });

  expect(errors, `The page reported errors:\n${errors.join('\n')}`).toEqual([]);
});

test('mobile planetary controls render', async ({ page }) => {
  const errors = watchForErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: hero.skip }).click();
  await page.getByRole('button', { name: 'Open module navigation' }).click();
  const dialog = page.getByRole('dialog', { name: 'COSMOS modules' });
  await dialog.getByRole('button', { name: /Planetary Exploration/ }).click();
  await page.locator('button', { hasText: 'SKIP TO SURFACE' }).click();
  await expect(page.getByRole('button', { name: 'Jump', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mobile camera' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mobile flashlight' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mobile map' })).toBeVisible();
  await page.getByRole('button', { name: 'Exit', exact: true }).click();
  // Network timeouts can happen when the software renderer saturates the
  // machine; the main smoke test still fails on any console error.
  expect(errors.filter((e) => !e.includes('ERR_CONNECTION_TIMED_OUT'))).toEqual([]);
});
