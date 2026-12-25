import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './coffee-machine.ts';

test('has no accessibility violations', async ({ machine, page }) => {
  await machine.pick('Latte');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((violation) => violation.id)).toEqual([]);
});

test('can be used with the keyboard alone', async ({ machine, page }) => {
  const tabTo = async (name: string) => {
    for (let presses = 0; presses < 25; presses++) {
      await page.keyboard.press('Tab');
      if (await machine.button(name).evaluate((button) => button === document.activeElement)) return;
    }
    throw new Error(`Could not reach ${name} with Tab`);
  };
  await tabTo('Latte');
  await page.keyboard.press('Enter');
  await tabTo('Insert ₹500');
  await page.keyboard.press('Space');
  await tabTo('Order');
  await page.keyboard.press('Enter');
  await expect(machine.notice).toHaveText('Order 41 is ready');
});
