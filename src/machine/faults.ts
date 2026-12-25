export type FaultId =
  | 'wrong-price' | 'sold-out' | 'double-discount' | 'exact-money'
  | 'lost-item' | 'double-order' | 'short-change' | 'kept-money';

/** The parts of the machine a player can tape the note to. */
export type PartId =
  | 'coffee' | 'extras' | 'bakes' | 'screen' | 'money'
  | 'loyalty' | 'order' | 'cancel' | 'tray' | 'change';

export const PARTS: Record<PartId, string> = {
  coffee: 'Coffee buttons',
  extras: 'Extras buttons',
  bakes: 'Bakes buttons',
  screen: 'Screen',
  money: 'Money slot',
  loyalty: 'Loyalty card',
  order: 'Order button',
  cancel: 'Cancel button',
  tray: 'Tray',
  change: 'Change cup',
};

/**
 * What a working machine does, written the way a tester would: do this, expect that.
 * Every "expected" follows "It should". Rule 1 is broken by the first fault, and so on.
 */
export const HOUSE_RULES = [
  { action: 'Pick each item', expected: 'add the price shown' },
  { action: 'Pick Cold brew', expected: 'say it’s sold out' },
  { action: 'Press Loyalty card twice', expected: 'take ₹30 off once' },
  { action: 'Pay exactly, then Order', expected: 'make your order' },
  { action: 'Buy two of the same', expected: 'serve both' },
  { action: 'Press Order twice, fast', expected: 'serve you once' },
  { action: 'Buy a latte with ₹500', expected: 'give the right change' },
  { action: 'Pay, then Cancel', expected: 'give it all back' },
] as const;

export interface Fault {
  id: FaultId;
  /** Index into HOUSE_RULES, counted from 1. */
  rule: number;
  name: string;
  /** Where the fault is. The first part is the best answer. */
  parts: PartId[];
  story: string;
  lesson: string;
  /** The line in rules.ts when it works, and when it is broken. */
  works: string;
  broken: string;
  /** Title of the UI test that is replayed in the reveal. */
  caughtBy: string;
}

export const FAULTS: readonly Fault[] = [
  {
    id: 'wrong-price', rule: 1, name: 'Wrong price', parts: ['extras'],
    story: 'Oat milk is marked ₹40, but the machine added ₹50.',
    lesson: 'Check every price, not a sample. Only one was wrong.',
    works: 'price', broken: 'price + 10',
    caughtBy: 'charges the price on every button',
  },
  {
    id: 'sold-out', rule: 2, name: 'Sells sold out', parts: ['coffee'],
    story: 'Cold brew was marked sold out, but the machine sold it anyway.',
    lesson: 'Try what should be refused, not only what should work.',
    works: '!itemFor(id).soldOut', broken: 'true',
    caughtBy: 'will not sell what is sold out',
  },
  {
    id: 'double-discount', rule: 3, name: 'Double discount', parts: ['loyalty'],
    story: 'Every press of the loyalty card took another ₹30 off.',
    lesson: 'Press things twice. Once-only rules break on the second try.',
    works: 'Math.min(presses, 1)', broken: 'presses',
    caughtBy: 'takes the loyalty discount once',
  },
  {
    id: 'exact-money', rule: 4, name: 'Refuses exact money', parts: ['money', 'order'],
    story: 'The machine refused the exact money and asked for ₹0 more.',
    lesson: 'Test the exact limit, not just either side of it.',
    works: 'paid >= total', broken: 'paid > total',
    caughtBy: 'accepts the exact money',
  },
  {
    id: 'lost-item', rule: 5, name: 'Missing item', parts: ['tray'],
    story: 'Order two of the same thing and only one came out.',
    lesson: 'Repeat an item. Lists often lose their duplicates.',
    works: '[...items]', broken: '[...new Set(items)]',
    caughtBy: 'serves everything in the order, repeats included',
  },
  {
    id: 'double-order', rule: 6, name: 'Double order', parts: ['order', 'tray'],
    story: 'Pressing Order twice made everything twice, for one payment.',
    lesson: 'Impatient people double-click. The server has to expect it.',
    works: 'orders.get(key)', broken: 'undefined',
    caughtBy: 'makes one order when Order is pressed twice',
  },
  {
    id: 'short-change', rule: 7, name: 'Short change', parts: ['change'],
    story: 'The change was always ₹10 short.',
    lesson: 'Do the sum yourself. Don’t trust the number you are shown.',
    works: 'paid - total', broken: 'paid - total - 10',
    caughtBy: 'gives the right change',
  },
  {
    id: 'kept-money', rule: 8, name: 'Keeps your money', parts: ['cancel', 'change'],
    story: 'Cancel cleared the order but kept your money.',
    lesson: 'Test the way out as well as the way through.',
    works: 'paid', broken: '0',
    caughtBy: 'gives all the money back on cancel',
  },
];

/** The order to try the rules in: quick ones first, every price last. */
export const CHECK_ORDER: readonly FaultId[] = [
  'short-change', 'lost-item', 'sold-out', 'double-discount', 'exact-money', 'double-order', 'kept-money', 'wrong-price',
];

export const faultFor = (id: FaultId): Fault => FAULTS.find((fault) => fault.id === id)!;
export const isFault = (id: unknown): id is FaultId => FAULTS.some((fault) => fault.id === id);
