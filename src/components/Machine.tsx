import { useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { DISCOUNT, MENU, MONEY, rupees, type Item, type Row } from '../machine/menu.ts';
import { PARTS, type FaultId, type PartId } from '../machine/faults.ts';
import { rulesFor } from '../machine/rules.ts';
import { createReducer, newMachine, totalOf } from '../machine/state.ts';
import { placeOrder, plant } from '../api/client.ts';
import { Cup, Icon } from './Icon.tsx';

const BREW_MS = 800;
const ROWS: Row[] = ['coffee', 'extras', 'bakes'];

interface Props {
  fault: FaultId | null;
  /** The player has picked up the note and is choosing a part. */
  choosing?: boolean;
  hovered?: PartId | null;
  taped?: PartId | null;
  onChoose?: (part: PartId) => void;
  /** Called on every press. The game starts its clock on the first one. */
  onUse?: () => void;
}

export function Machine({ fault, choosing = false, hovered = null, taped = null, onChoose, onUse }: Props) {
  const rules = useMemo(() => rulesFor(fault), [fault]);
  const reducer = useMemo(() => createReducer(rules), [rules]);
  const [state, dispatch] = useReducer(reducer, 1, newMachine);
  const customer = useRef(crypto.randomUUID());

  useEffect(() => plant(fault), [fault]);

  const making = state.phase === 'making';
  useEffect(() => {
    if (!making || !state.orders.length) return;
    const timer = setTimeout(() => dispatch({ type: 'finished' }), BREW_MS);
    return () => clearTimeout(timer);
  }, [making, state.orders.length]);

  const total = totalOf(state, rules);

  const order = async () => {
    dispatch({ type: 'order' });
    const ready = state.phase === 'picking' && state.items.length > 0 && rules.enoughMoney(state.paid, total);
    if (!ready && !making) return;
    const { visit, items, discounts, paid } = state;
    const reply = await placeOrder({ key: `${customer.current}-${visit}`, items, discounts, paid });
    if (reply.order) dispatch({ type: 'delivered', visit, order: reply.order });
    else dispatch({ type: 'refused', visit, error: reply.error ?? 'Something went wrong' });
  };

  const finished = state.phase === 'served' || state.phase === 'cancelled';
  const served = state.phase === 'served' ? state.orders.flatMap((order) => order.served) : [];
  const change = finished ? state.change : null;

  // On a small screen the tray can be out of sight, and what lands there is the clue.
  const tray = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!finished) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    tray.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [finished]);

  const part = (id: PartId, children: ReactNode, className = '') => (
    <div className={`part part-${id} ${className}`} data-part={id} data-hovered={hovered === id || undefined}>
      <div className="part-body" inert={choosing}>{children}</div>
      {choosing && (
        <button type="button" className="part-choose" onClick={() => onChoose?.(id)}>
          <span>{PARTS[id]}</span>
        </button>
      )}
      {taped === id && <span className="note note-taped">Out of order</span>}
    </div>
  );

  return (
    <section className="machine" aria-label="Coffee machine" data-phase={state.phase} onClickCapture={onUse}>
      <header className="sign">
        <span className="sign-cup"><Cup /></span>
        <strong>Coffee</strong>
        <span className="sign-steps">Pick, pay,<br />press Order</span>
      </header>

      <div className="menu">
        {ROWS.map((row) => (
          <div key={row} className="menu-row">
            {part(row, (
              <div role="group" aria-label={PARTS[row]} className="keys">
                {MENU.filter((item) => item.row === row).map((item) => (
                  <Key
                    key={item.id}
                    item={item}
                    count={state.items.filter((id) => id === item.id).length}
                    onPress={() => dispatch({ type: 'pick', id: item.id })}
                  />
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="panel">
        {part('screen', (
          <div className="screen">
            <p aria-live="polite" data-testid="notice">{state.notice}</p>
            <dl>
              <div><dt>Items</dt><dd data-testid="items">{state.items.length}</dd></div>
              <div><dt>Card</dt><dd data-testid="discount">{state.discounts ? `-${rupees(state.discounts * DISCOUNT)}` : rupees(0)}</dd></div>
              <div><dt>Total</dt><dd data-testid="total">{rupees(total)}</dd></div>
              <div><dt>Paid</dt><dd data-testid="paid">{rupees(state.paid)}</dd></div>
            </dl>
          </div>
        ))}
        {part('money', (
          <div role="group" aria-label="Money slot" className="money">
            {MONEY.map((amount) => (
              <button key={amount} type="button" className={`cash cash-${amount}`} aria-label={`Insert ${rupees(amount)}`} onClick={() => dispatch({ type: 'insert', amount })}>
                {rupees(amount)}
              </button>
            ))}
            <i className="slot" />
          </div>
        ))}
        {part('loyalty', (
          <button type="button" className="loyalty" onClick={() => dispatch({ type: 'loyalty' })}>
            <span className="loyalty-dots" aria-hidden="true">{[1, 2, 3, 4, 5].map((dot) => <i key={dot} />)}</span>
            Loyalty card <b>{rupees(DISCOUNT)} off</b>
          </button>
        ))}
        {part('order', <button type="button" className="order" onClick={order}>Order</button>)}
        {part('cancel', <button type="button" className="cancel" onClick={() => dispatch({ type: 'cancel' })}>Cancel</button>)}
      </div>

      {part('tray', (
        <div ref={tray} className="tray" data-testid="tray" data-many={served.length > 9 || undefined}>
          {making ? (
            <p className="brewing">Making it<i /><i /><i /></p>
          ) : served.length ? (
            <ul aria-label="Tray">
              {served.map((id, index) => (
                <li key={index} style={{ animationDelay: `${index * 60}ms` }}>
                  <Icon id={id} />
                  <span>{MENU.find((item) => item.id === id)!.name}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Your order comes out here</p>
          )}
        </div>
      ))}
      {part('change', (
        <div className="change">
          <p>Change</p>
          <output data-testid="change" data-empty={change === null || undefined}>
            {change === null ? 'Nothing yet' : change === 0 ? 'No change' : rupees(change)}
          </output>
          <span className="coins" aria-hidden="true">
            {inCoins(change ?? 0).map((amount, index) => (
              <i key={index} className={`cash-${amount}`} style={{ animationDelay: `${index * 50}ms` }}>{amount}</i>
            ))}
          </span>
        </div>
      ))}
    </section>
  );
}

function Key({ item, count, onPress }: { item: Item; count: number; onPress: () => void }) {
  return (
    <button type="button" className="key" data-item={item.id} data-picked={count > 0 || undefined} data-sold-out={item.soldOut} onClick={onPress}>
      <Icon id={item.id} />
      <b>{item.name}</b>
      <span>{item.soldOut ? 'Sold out' : rupees(item.price)}</span>
      {count > 0 && <em>{count}<span className="sr"> picked</span></em>}
    </button>
  );
}

function inCoins(amount: number) {
  const pieces: number[] = [];
  for (const value of [...MONEY].reverse()) {
    while (amount >= value && pieces.length < 8) {
      pieces.push(value);
      amount -= value;
    }
  }
  return pieces;
}
