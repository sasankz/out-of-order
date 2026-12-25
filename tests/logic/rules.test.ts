import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { createServer } from '../../src/api/server.ts';
import { DISCOUNT, itemFor, MENU, type ItemId } from '../../src/machine/menu.ts';
import type { FaultId } from '../../src/machine/faults.ts';
import { rulesFor } from '../../src/machine/rules.ts';

const rules = rulesFor((process.env.FAULT || null) as FaultId | null);

const items = fc.array(fc.constantFrom<ItemId[]>(...MENU.filter((item) => !item.soldOut).map((item) => item.id)), { minLength: 1, maxLength: 12 });
const money = fc.integer({ min: 0, max: 5000 });
const marked = (order: ItemId[]) => order.reduce((sum, id) => sum + itemFor(id).price, 0);

// Rule 1
test('the total is the sum of the marked prices', async () => {
  await fc.assert(fc.property(items, (order) => {
    expect(rules.total(order, 0)).toBe(marked(order));
  }));
});

// Rule 2
test('nothing marked sold out can be sold', () => {
  for (const { id, soldOut } of MENU) expect(rules.canSell(id)).toBe(!soldOut);
});

// Rule 3
test('no number of card presses gives a second discount', async () => {
  await fc.assert(fc.property(items, fc.integer({ min: 1, max: 20 }), (order, presses) => {
    expect(rules.total(order, rules.discounts(presses))).toBe(rules.total(order, 0) - DISCOUNT);
  }));
});

// Rule 4
test('the exact total is enough and one rupee less is not', async () => {
  await fc.assert(fc.property(items, (order) => {
    const total = marked(order);
    expect(rules.enoughMoney(total, total)).toBe(true);
    expect(rules.enoughMoney(total - 1, total)).toBe(false);
  }));
});

// Rule 5
test('what comes out is what was ordered', async () => {
  await fc.assert(fc.property(items, (order) => {
    expect(rules.serve(order)).toEqual(order);
  }));
});

// Rule 6
test('repeating a request never makes a second order', async () => {
  await fc.assert(fc.property(items, fc.uuid(), (order, key) => {
    const server = createServer(rules);
    const send = () => server.placeOrder({ key, items: order, paid: 5000 }).body;
    expect(send()).toEqual(send());
  }));
});

// Rule 7
test('the total and the change add up to what was paid', async () => {
  await fc.assert(fc.property(money, money, (total, extra) => {
    expect(total + rules.change(total + extra, total)).toBe(total + extra);
  }));
});

// Rule 8
test('cancel refunds every rupee', async () => {
  await fc.assert(fc.property(money, (paid) => {
    expect(rules.refund(paid)).toBe(paid);
  }));
});
