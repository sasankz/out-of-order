import { itemFor, MAX_ITEMS, MAX_PAID, rupees, type ItemId } from './menu.ts';
import type { Rules } from './rules.ts';
import type { Order } from '../api/server.ts';

export interface MachineState {
  phase: 'picking' | 'making' | 'served' | 'cancelled';
  /** Counts customers. Each one gets a new order key. */
  visit: number;
  items: ItemId[];
  discounts: number;
  paid: number;
  orders: Order[];
  change: number | null;
  notice: string;
}

export type Action =
  | { type: 'pick'; id: ItemId }
  | { type: 'loyalty' }
  | { type: 'insert'; amount: number }
  | { type: 'order' }
  | { type: 'delivered'; visit: number; order: Order }
  | { type: 'refused'; visit: number; error: string }
  | { type: 'finished' }
  | { type: 'cancel' };

export const READY = 'Pick your coffee';

export const newMachine = (visit = 1): MachineState => ({
  phase: 'picking', visit, items: [], discounts: 0, paid: 0, orders: [], change: null, notice: READY,
});

export const totalOf = (state: MachineState, rules: Rules) => rules.total(state.items, state.discounts);

export const createReducer = (rules: Rules) =>
  function reduce(state: MachineState, action: Action): MachineState {
    if (action.type === 'delivered' || action.type === 'refused') {
      if (action.visit !== state.visit) return state;
      if (action.type === 'refused') return { ...state, phase: 'picking', notice: action.error };
      if (state.orders.some((order) => order.number === action.order.number)) return state;
      return { ...state, orders: [...state.orders, action.order], change: action.order.change };
    }
    if (action.type === 'finished') {
      return state.phase === 'making' ? { ...state, phase: 'served', notice: `Order ${state.orders[0].number} is ready` } : state;
    }
    if (state.phase === 'making') return state;

    // The last customer took their order, so the next press starts a new one.
    const current = state.phase === 'picking' ? state : newMachine(state.visit + 1);

    switch (action.type) {
      case 'pick': {
        const { name } = itemFor(action.id);
        if (!rules.canSell(action.id)) return { ...current, notice: `${name} is sold out` };
        if (current.items.length >= MAX_ITEMS) return { ...current, notice: 'That is all I can carry' };
        return settle({ ...current, items: [...current.items, action.id] }, name);
      }
      case 'loyalty': {
        if (!current.items.length) return { ...current, notice: 'Pick something first' };
        const discounts = rules.discounts(current.discounts + 1);
        if (discounts === current.discounts) return { ...current, notice: 'Card already used' };
        return settle({ ...current, discounts }, 'Card accepted');
      }
      case 'insert':
        if (current.paid + action.amount > MAX_PAID) return { ...current, notice: 'That is plenty' };
        return settle({ ...current, paid: current.paid + action.amount }, `${rupees(action.amount)} in`);
      case 'order': {
        if (!current.items.length) return { ...state, notice: 'Pick something first' };
        const missing = totalOf(current, rules) - current.paid;
        if (!rules.enoughMoney(current.paid, totalOf(current, rules))) return { ...current, notice: `Add ${rupees(missing)} more` };
        return { ...current, phase: 'making', notice: 'Making it' };
      }
      case 'cancel':
        if (state.phase !== 'picking' || (!state.items.length && !state.paid)) return { ...state, notice: 'Nothing to cancel' };
        return { ...newMachine(state.visit), phase: 'cancelled', change: rules.refund(state.paid), notice: 'Order cancelled' };
    }
  };

const settle = (state: MachineState, notice: string): MachineState => ({ ...state, notice });
