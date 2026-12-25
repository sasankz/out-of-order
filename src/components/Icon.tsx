import type { ReactNode } from 'react';
import type { ItemId } from '../machine/menu.ts';

const line = { fill: 'none', stroke: 'var(--ink)', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const steam = (
  <g {...line} strokeWidth={2.2} opacity={0.7}>
    <path d="M18 13c-2.5-3 2-4.5-.5-8M28 13c-2.5-3 2-4.5-.5-8" />
  </g>
);

const DRAWINGS: Record<ItemId, ReactNode> = {
  espresso: (
    <>
      {steam}
      <path d="M5 40h36" {...line} strokeWidth={4} />
      <path d="M33 23h3.5a4.5 4.5 0 0 1 0 9H32" {...line} />
      <path d="M11 19h23v8c0 6-4 10-9 10h-5c-5 0-9-4-9-10z" fill="var(--paper)" />
      <path d="M11 19h23v5H11z" fill="var(--coffee)" />
      <path d="M11 19h23v8c0 6-4 10-9 10h-5c-5 0-9-4-9-10z" {...line} />
    </>
  ),
  latte: (
    <>
      <path d="M12 7h24l-3 34H15z" fill="var(--latte)" />
      <path d="M12 7h24l-.8 9H12.8z" fill="var(--paper)" />
      <path d="M14.3 33h19.4L33 41H15z" fill="var(--milk)" />
      <path d="M12.8 16h22.4M12 7h24l-3 34H15z" {...line} />
    </>
  ),
  mocha: (
    <>
      <path d="M35 27h2.5a4.5 4.5 0 0 1 0 9H33" {...line} />
      <path d="M9 22h26v8c0 7-4 11-10 11h-6C13 41 9 37 9 30z" fill="var(--coffee)" />
      <path d="M9 22h26v8c0 7-4 11-10 11h-6C13 41 9 37 9 30z" {...line} />
      <path d="M9 22c-4-4 0-9 4-8 0-6 7-9 10-4 5-3 9 2 7 5 5-1 8 4 5 7z" {...line} fill="var(--paper)" />
      <path d="M17 15l2 2M25 14l-1 3M22 19l2-1" stroke="var(--body)" strokeWidth={2.4} strokeLinecap="round" />
    </>
  ),
  'cold-brew': (
    <>
      <path d="M27 15l5-12" stroke="var(--body)" strokeWidth={3.4} strokeLinecap="round" />
      <path d="M11 13h26l-3 29H14z" fill="var(--wall)" />
      <path d="M11.8 20h24.4L34 42H14z" fill="var(--coffee)" />
      <path d="M16 23l7-2 2 7-7 2zM25 30l6-2 2 6-6 2z" {...line} fill="var(--wall)" strokeWidth={2} />
      <path d="M11 13h26l-3 29H14z" {...line} />
    </>
  ),
  'extra-shot': (
    <>
      <path d="M13 13h22l-3 28H16z" fill="var(--paper)" />
      <path d="M14.3 24h19.4L32 41H16z" fill="var(--coffee)" />
      <path d="M14.3 24h19.4l-.5 4.5H14.8z" fill="var(--crust)" />
      <path d="M13 13h22l-3 28H16z" {...line} />
    </>
  ),
  'oat-milk': (
    <>
      <path d="M12 17l5-10h14l5 10v25H12z" fill="var(--paper)" />
      <path d="M12 23h24v12H12z" fill="var(--lit)" />
      <path d="M24 33v-8M24 29c-4 0-5-2-5-4 3 0 5 1 5 4zM24 29c4 0 5-2 5-4-3 0-5 1-5 4z" {...line} strokeWidth={2} />
      <path d="M12 17l5-10h14l5 10v25H12zM12 17h24" {...line} />
    </>
  ),
  vanilla: (
    <>
      <path d="M20 5h8v5h-8z" {...line} fill="var(--body)" />
      <path d="M20 10h8v6c5 2 7 5 7 9v17H13V25c0-4 2-7 7-9z" fill="var(--milk)" />
      <path d="M13 27h22v9H13z" {...line} fill="var(--paper)" strokeWidth={2} />
      <path d="M20 10h8v6c5 2 7 5 7 9v17H13V25c0-4 2-7 7-9z" {...line} />
    </>
  ),
  cream: (
    <>
      <path d="M11 32h26l-3 10H14z" {...line} fill="var(--wall)" />
      <path d="M10 32c-2-4 1-7 5-7-2-5 2-8 6-7-1-5 2-7 4-11 1 5 4 6 3 11 4 0 6 4 4 7 5 0 7 4 5 7z" {...line} fill="var(--paper)" />
      <path d="M17 26c4 2 9 2 13 0" {...line} strokeWidth={2} />
    </>
  ),
  croissant: (
    <>
      <path d="M4 34C3 20 12 11 24 11s21 9 20 23c-3 3-8 2-9-2-2-4-6-6-11-6s-9 2-11 6c-1 4-6 5-9 2z" {...line} fill="var(--crust)" />
      <path d="M13 15l4 12M24 11v15M35 15l-4 12" {...line} strokeWidth={2.2} />
    </>
  ),
  cookie: (
    <>
      <circle cx="24" cy="25" r="17" {...line} fill="var(--crust)" />
      <g fill="var(--coffee)">
        <circle cx="18" cy="18" r="3" /><circle cx="30" cy="20" r="3.4" /><circle cx="22" cy="28" r="3.2" /><circle cx="33" cy="31" r="2.6" /><circle cx="15" cy="32" r="2.4" />
      </g>
    </>
  ),
  'banana-bread': (
    <>
      <path d="M11 23C5 18 9 9 24 9s19 9 13 14v18H11z" fill="var(--crust)" />
      <path d="M15 23c-3-4 0-9 9-9s12 5 9 9v14H15z" fill="var(--milk)" />
      <g fill="var(--coffee)"><circle cx="20" cy="22" r="1.7" /><circle cx="28" cy="25" r="1.7" /><circle cx="21" cy="31" r="1.7" /><circle cx="28" cy="33" r="1.4" /></g>
      <path d="M11 23C5 18 9 9 24 9s19 9 13 14v18H11z" {...line} />
    </>
  ),
  'cinnamon-roll': (
    <>
      <circle cx="24" cy="25" r="17" {...line} fill="var(--crust)" />
      <path d="M24 25c0-2 3-2 3 1 0 4-7 4-7-1 0-7 12-7 12 1 0 9-17 9-17-1 0-11 20-12 22-1" {...line} strokeWidth={2.4} stroke="var(--coffee)" />
      <path d="M11 17c4-6 12-9 19-6 2 3-2 5-5 3-2 5-6 1-8 3-2 3-6 3-6 0z" {...line} fill="var(--paper)" strokeWidth={2} />
    </>
  ),
};

export const Icon = ({ id }: { id: ItemId }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true" className="icon">{DRAWINGS[id]}</svg>
);

export const Cup = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true" className="icon">{DRAWINGS.espresso}</svg>
);
