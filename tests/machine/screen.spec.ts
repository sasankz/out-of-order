import { MENU, rupees } from '../../src/machine/menu.ts';
import { expect, rule, test } from './coffee-machine.ts';

test('charges the price on every button', rule(1), async ({ machine }) => {
  let sum = 0;
  for (const { name, price } of MENU.filter((item) => !item.soldOut)) {
    await machine.pick(name);
    sum += price;
    await expect(machine.total).toHaveText(rupees(sum));
  }
});

test('will not sell what is sold out', rule(2), async ({ machine }) => {
  await machine.pick('Cold brew');
  await expect(machine.total).toHaveText('₹0');
  await expect(machine.notice).toHaveText('Cold brew is sold out');
});

test('takes the loyalty discount once', rule(3), async ({ machine }) => {
  await machine.pick('Latte');
  await machine.useLoyaltyCard();
  await machine.useLoyaltyCard();
  await expect(machine.total).toHaveText('₹150');
});

test('accepts the exact money', rule(4), async ({ machine }) => {
  await machine.pick('Croissant');
  await machine.insert(100, 50);
  await machine.order();
  await expect(machine.notice).toHaveText('Order 41 is ready');
  await expect(machine.change).toHaveText('No change');
});

test('asks for more when there is not enough money', async ({ machine }) => {
  await machine.pick('Latte');
  await machine.insert(100);
  await machine.order();
  await expect(machine.notice).toHaveText('Add ₹80 more');
  await expect(machine.served).toHaveCount(0);
});

test('serves everything in the order, repeats included', rule(5), async ({ machine }) => {
  await machine.pick('Cookie', 'Cookie', 'Latte');
  await machine.insert(500);
  await machine.order();
  await expect(machine.served).toHaveCount(3);
  await expect(machine.served).toHaveText(['Cookie', 'Cookie', 'Latte']);
});

test('makes one order when Order is pressed twice', rule(6), async ({ machine }) => {
  await machine.pick('Mocha');
  await machine.insert(500);
  await machine.orderTwice();
  await expect(machine.served).toHaveCount(1);
});

test('gives the right change', rule(7), async ({ machine }) => {
  await machine.pick('Latte', 'Cookie');
  await machine.insert(500);
  await machine.order();
  await expect(machine.change).toHaveText('₹240');
});

test('gives all the money back on cancel', rule(8), async ({ machine }) => {
  await machine.pick('Espresso');
  await machine.insert(100, 50);
  await machine.cancel();
  await expect(machine.change).toHaveText('₹150');
  await expect(machine.total).toHaveText('₹0');
});

test('starts fresh for the next customer', async ({ machine }) => {
  await machine.pick('Espresso');
  await machine.useLoyaltyCard();
  await machine.insert(500);
  await machine.order();
  await expect(machine.notice).toHaveText('Order 41 is ready');
  await machine.pick('Croissant');
  await expect(machine.total).toHaveText('₹150');
  await expect(machine.paid).toHaveText('₹0');
  await expect(machine.served).toHaveCount(0);
});
