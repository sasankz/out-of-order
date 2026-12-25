import { expect, rule, test } from './coffee-machine.ts';

test('prices an order from the menu', rule(1), async ({ machine }) => {
  const { body } = await machine.post({ key: 'a', items: ['latte', 'oat-milk'], paid: 500 });
  expect(body.total).toBe(220);
});

test('refuses a sold-out item', rule(2), async ({ machine }) => {
  const { status } = await machine.post({ key: 'a', items: ['cold-brew'], paid: 500 });
  expect(status).toBe(409);
});

test('applies one discount however many are sent', rule(3), async ({ machine }) => {
  const { body } = await machine.post({ key: 'a', items: ['latte'], discounts: 3, paid: 500 });
  expect(body.total).toBe(150);
});

test('accepts a payment equal to the total', rule(4), async ({ machine }) => {
  const { status } = await machine.post({ key: 'a', items: ['cookie'], paid: 80 });
  expect(status).toBe(201);
});

test('refuses a payment below the total', async ({ machine }) => {
  const { status } = await machine.post({ key: 'a', items: ['cookie'], paid: 79 });
  expect(status).toBe(402);
});

test('returns every item, repeats included', rule(5), async ({ machine }) => {
  const { body } = await machine.post({ key: 'a', items: ['cookie', 'cookie', 'mocha'], paid: 500 });
  expect(body.served.length).toBe(3);
});

test('returns the same order when a request is repeated', rule(6), async ({ machine }) => {
  const first = await machine.post({ key: 'a', items: ['mocha'], paid: 500 });
  const second = await machine.post({ key: 'a', items: ['mocha'], paid: 500 });
  expect(second.body.number).toBe(first.body.number);
});

test('returns the money that was not spent', rule(7), async ({ machine }) => {
  const { body } = await machine.post({ key: 'a', items: ['espresso'], paid: 200 });
  expect(body.change).toBe(80);
});

test('rejects requests that make no sense', async ({ machine }) => {
  for (const nonsense of [{}, { key: 'a', items: [] }, { key: 'a', items: ['tea' as never] }, { key: 'a', items: ['mocha' as const], paid: -1 }]) {
    const { status } = await machine.post(nonsense);
    expect(status).toBe(400);
  }
});
