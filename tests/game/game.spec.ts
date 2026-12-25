import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const note = (page: Page) => page.getByRole('button', { name: 'Out of order' });
const choose = (page: Page, part: string) => page.getByRole('button', { name: part, exact: true }).click();

async function start(page: Page, fault = 'short-change') {
  await page.goto(`/?play=${fault}`);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('heading', { name: 'Round 1 of 8' })).toBeVisible();
}

test('the machine works before the game starts', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Latte/ }).click();
  await page.getByRole('button', { name: 'Insert ₹500' }).click();
  await page.getByRole('button', { name: 'Order', exact: true }).click();
  await expect(page.getByTestId('change')).toHaveText('₹320');
});

test('pressing the note and choosing the broken part wins the round', async ({ page }) => {
  await start(page);
  await note(page).click();
  await choose(page, 'Change cup');
  await expect(page.getByRole('heading', { name: 'You found it' })).toBeFocused();
  await expect(page.getByText('The change was always ₹10 short.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Test report' })).toContainText('Expected₹240Got₹230');
});

test('dragging the note onto the broken part wins the round', async ({ page }) => {
  await start(page);
  await note(page).dragTo(page.locator('[data-part=change]'));
  await expect(page.getByRole('heading', { name: 'You found it' })).toBeVisible();
});

test('the start screen says how to play', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText([/^Use the machine/, /^Check what you get/, /Put the note on the broken part/]);
});

test('a round says what to do, and what should happen', async ({ page }) => {
  await start(page);
  await expect(page.getByRole('heading')).toContainText('Find the broken part');
  const checks = page.getByRole('region', { name: 'Things to try' }).getByRole('listitem');
  await expect(checks).toHaveCount(8);
  await expect(checks.first()).toHaveText('Buy a latte with ₹500 It should give the right change');
  await expect(page.getByText('Found it? Put this note on the broken part.')).toBeVisible();
  await note(page).click();
  await expect(page.getByText('Now press the broken part.')).toBeVisible();
});

test('the clock waits for the first press', async ({ page }) => {
  await page.clock.install();
  await start(page);
  const timer = page.getByRole('timer');
  await page.clock.runFor(20_000);
  await expect(timer).toHaveText('1:00');
  await expect(page.getByText('The clock starts when you do.')).toBeVisible();
  await page.getByRole('button', { name: /^Latte/ }).click();
  await page.clock.runFor(10_000);
  await expect(timer).toHaveText('0:50');
  await expect(page.getByText('The clock starts when you do.')).toBeHidden();
});

test('dropping the note on the wall changes nothing', async ({ page }) => {
  await start(page);
  await note(page).dragTo(page.getByRole('heading', { name: 'Round 1 of 8' }));
  await expect(page.locator('.feedback')).toBeEmpty();
  await expect(page.locator('.part-choose')).toHaveCount(0);
});

test('a wrong part costs five seconds', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T10:00:00') });
  await start(page);
  await page.clock.pauseAt(new Date('2026-01-01T10:00:30'));
  const timer = page.getByRole('timer');
  const before = await timer.textContent();
  await note(page).click();
  await choose(page, 'Tray');
  await expect(page.locator('.feedback')).toHaveText('Not the tray. 5 seconds lost.');
  const secondsIn = (text: string | null) => Number(text!.split(':')[0]) * 60 + Number(text!.split(':')[1]);
  expect(secondsIn(before) - secondsIn(await timer.textContent())).toBe(5);
});

test('the round ends when the time runs out', async ({ page }) => {
  await page.clock.install();
  await start(page, 'kept-money');
  await page.getByRole('button', { name: /^Latte/ }).click();
  await page.clock.runFor(61_000);
  await expect(page.getByRole('heading', { name: 'Time’s up' })).toBeVisible();
  await expect(page.getByText('Cancel cleared the order but kept your money.')).toBeVisible();
});

test('there is no time limit when playing without the clock', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?play=short-change');
  await page.getByLabel('Play without the clock').check();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.getByRole('button', { name: /^Latte/ }).click();
  await page.clock.runFor(90_000);
  await expect(page.getByRole('timer')).toHaveText('1:30');
});

test('Escape puts the note down', async ({ page }) => {
  await start(page);
  await note(page).click();
  await expect(page.locator('.part-choose')).toHaveCount(10);
  await page.keyboard.press('Escape');
  await expect(page.locator('.part-choose')).toHaveCount(0);
});

test('a whole game can be played to the score', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Play without the clock').check();
  await page.getByRole('button', { name: 'Start' }).click();
  const parts = ['Change cup', 'Extras buttons', 'Coffee buttons', 'Loyalty card', 'Money slot', 'Tray', 'Order button', 'Cancel button'];
  for (let round = 1; round <= 8; round++) {
    await expect(page.getByRole('heading', { name: `Round ${round} of 8` })).toBeVisible();
    for (const part of parts) {
      await note(page).click();
      await choose(page, part);
      if (await page.locator('.stage[data-stage=taped]').count()) break;
    }
    await page.getByRole('button', { name: round < 8 ? 'Next round' : 'See your score' }).click();
  }
  await expect(page.getByRole('heading', { name: 'You found 8 of 8' })).toBeVisible();
  await expect(page.getByRole('row')).toHaveCount(9);
});

test('the grid shows a caught mark for every fault', async ({ page }) => {
  await page.goto('/#tests');
  await expect(page.getByRole('heading', { name: 'How the tests catch them' })).toBeVisible();
  await expect(page.getByText('8 of 8')).toBeVisible();
  await page.getByRole('button', { name: 'gives the right change' }).click();
  await expect(page.getByLabel('Test code')).toContainText("toHaveText('₹240')");
});

test.describe('has no accessibility violations', () => {
  const scan = async (page: Page) => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(', ')}`)).toEqual([]);
  };

  test('at the start', async ({ page }) => {
    await page.goto('/');
    await scan(page);
  });

  test('during a round', async ({ page }) => {
    await start(page);
    await scan(page);
    await note(page).click();
    await scan(page);
  });

  test('during a round on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await start(page);
    await scan(page);
  });

  test('in the reveal and the score', async ({ page }) => {
    await start(page);
    await note(page).click();
    await choose(page, 'Change cup');
    await page.getByRole('button', { name: 'Next round' }).waitFor();
    await scan(page);
    await page.getByRole('button', { name: 'Stop here' }).click();
    await scan(page);
  });

  test('in the test grid', async ({ page }) => {
    await page.goto('/#tests');
    await page.getByRole('button', { name: 'gives the right change' }).click();
    await scan(page);
  });
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`fits a ${width}px wide screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await start(page);
    expect(await overflow()).toBeLessThanOrEqual(0);
    await note(page).click();
    await choose(page, 'Change cup');
    await expect(page.locator('.note-taped')).toBeVisible();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Next round' }).waitFor();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.goto('/#tests');
    expect(await overflow()).toBeLessThanOrEqual(0);
  });
}

// The player needs all of this at once: what to try, where the result lands, and the note.
for (const [width, height] of [[1440, 860], [1280, 650], [1024, 768], [820, 1100], [700, 800], [612, 724], [540, 760], [412, 740], [390, 664], [360, 640]]) {
  test(`a round needs no scrolling at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await start(page);
    await page.getByRole('button', { name: /^Latte/ }).click();
    await page.getByRole('button', { name: 'Insert ₹500' }).click();
    await page.getByRole('button', { name: 'Order', exact: true }).click();
    await expect(page.getByTestId('change')).toHaveText('₹310');
    expect(await page.evaluate(() => scrollY)).toBe(0);
    // A part covered by something else, such as the bar on a phone, fails a trial click.
    for (const part of [page.getByTestId('tray'), page.locator('.change'), page.locator('.checks li').first(), note(page)]) {
      await expect(part).toBeInViewport({ ratio: 1 });
      await part.click({ trial: true });
    }
  });
}

test('on a very short screen the result scrolls into view', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 553 });
  await start(page);
  await expect(page.getByTestId('tray')).not.toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: /^Latte/ }).click();
  await page.getByRole('button', { name: 'Insert ₹500' }).click();
  await page.getByRole('button', { name: 'Order', exact: true }).click();
  await expect(page.getByTestId('change')).toHaveText('₹310');
  await expect(page.getByTestId('tray')).toBeInViewport({ ratio: 1 });
});
