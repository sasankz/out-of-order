import { isItem, itemFor, MAX_ITEMS, rupees, type ItemId } from '../machine/menu.ts';
import type { Rules } from '../machine/rules.ts';

export interface OrderRequest {
  /** One key per order, so a repeated request can be recognised. */
  key: string;
  items: ItemId[];
  discounts: number;
  paid: number;
}

export interface Order {
  number: number;
  served: ItemId[];
  total: number;
  paid: number;
  change: number;
}

export type Reply = { status: 200 | 201; body: Order } | { status: 400 | 402 | 409; body: { error: string } };

const refuse = (status: 400 | 402 | 409, error: string): Reply => ({ status, body: { error } });

/** The order API. It keeps its own copy of the rules and never trusts the screen. */
export function createServer(rules: Rules) {
  const orders = new Map<string, Order>();
  let next = 41;

  return {
    placeOrder(request: Partial<OrderRequest> | null): Reply {
      const { key, items, discounts = 0, paid = 0 } = request ?? {};
      if (!key || !Array.isArray(items) || !items.length || items.length > MAX_ITEMS || !items.every(isItem))
        return refuse(400, 'That is not an order');
      if (![discounts, paid].every((amount) => Number.isInteger(amount) && amount >= 0))
        return refuse(400, 'That is not money');

      const earlier = rules.earlierOrder(orders, key);
      if (earlier) return { status: 200, body: earlier };

      const soldOut = items.find((id) => !rules.canSell(id));
      if (soldOut) return refuse(409, `${itemFor(soldOut).name} is sold out`);

      const total = rules.total(items, rules.discounts(discounts));
      if (!rules.enoughMoney(paid, total)) return refuse(402, `Add ${rupees(total - paid)} more`);

      const order: Order = { number: next++, served: rules.serve(items), total, paid, change: rules.change(paid, total) };
      orders.set(key, order);
      return { status: 201, body: order };
    },
  };
}
