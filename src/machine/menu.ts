export type Row = 'coffee' | 'extras' | 'bakes';

export type ItemId =
  | 'espresso' | 'latte' | 'mocha' | 'cold-brew'
  | 'extra-shot' | 'oat-milk' | 'vanilla' | 'cream'
  | 'croissant' | 'cookie' | 'banana-bread' | 'cinnamon-roll';

export interface Item {
  id: ItemId;
  name: string;
  /** The price printed on the button, in rupees. */
  price: number;
  row: Row;
  soldOut?: boolean;
}

export const MENU: readonly Item[] = [
  { id: 'espresso', name: 'Espresso', price: 120, row: 'coffee' },
  { id: 'latte', name: 'Latte', price: 180, row: 'coffee' },
  { id: 'mocha', name: 'Mocha', price: 210, row: 'coffee' },
  { id: 'cold-brew', name: 'Cold brew', price: 200, row: 'coffee', soldOut: true },
  { id: 'extra-shot', name: 'Extra shot', price: 50, row: 'extras' },
  { id: 'oat-milk', name: 'Oat milk', price: 40, row: 'extras' },
  { id: 'vanilla', name: 'Vanilla', price: 30, row: 'extras' },
  { id: 'cream', name: 'Cream', price: 30, row: 'extras' },
  { id: 'croissant', name: 'Croissant', price: 150, row: 'bakes' },
  { id: 'cookie', name: 'Cookie', price: 80, row: 'bakes' },
  { id: 'banana-bread', name: 'Banana bread', price: 130, row: 'bakes' },
  { id: 'cinnamon-roll', name: 'Cinnamon roll', price: 140, row: 'bakes' },
];

export const MONEY = [10, 50, 100, 500] as const;
export const DISCOUNT = 30;
export const MAX_ITEMS = 12;
export const MAX_PAID = 5000;

const byId = new Map(MENU.map((item) => [item.id, item]));

export const isItem = (id: unknown): id is ItemId => byId.has(id as ItemId);
export const itemFor = (id: ItemId): Item => byId.get(id)!;
export const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
