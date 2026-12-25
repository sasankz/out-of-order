import { DISCOUNT, itemFor, type ItemId } from './menu.ts';
import type { FaultId } from './faults.ts';
import type { Order } from '../api/server.ts';

/**
 * Every rule the machine follows, in one place. A planted fault breaks exactly
 * one of them, so the screen and the order API go wrong in the same way.
 */
export function rulesFor(fault: FaultId | null) {
  const is = (id: FaultId) => fault === id;

  // Rule 1
  const priceOf = (id: ItemId) => {
    const { price } = itemFor(id);
    return is('wrong-price') && id === 'oat-milk' ? price + 10 : price;
  };

  return {
    priceOf,

    // Rule 2
    canSell: (id: ItemId) => (is('sold-out') ? true : !itemFor(id).soldOut),

    // Rule 3
    discounts: (presses: number) => (is('double-discount') ? presses : Math.min(presses, 1)),

    // Rule 4
    enoughMoney: (paid: number, total: number) => (is('exact-money') ? paid > total : paid >= total),

    // Rule 5
    serve: (items: readonly ItemId[]) => (is('lost-item') ? [...new Set(items)] : [...items]),

    // Rule 6
    earlierOrder: (orders: Map<string, Order>, key: string) => (is('double-order') ? undefined : orders.get(key)),

    // Rule 7
    change: (paid: number, total: number) => Math.max(0, is('short-change') ? paid - total - 10 : paid - total),

    // Rule 8
    refund: (paid: number) => (is('kept-money') ? 0 : paid),

    total: (items: readonly ItemId[], discounts: number) =>
      Math.max(0, items.reduce((sum, id) => sum + priceOf(id), 0) - DISCOUNT * discounts),
  };
}

export type Rules = ReturnType<typeof rulesFor>;
