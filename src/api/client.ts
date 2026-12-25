import { rulesFor } from '../machine/rules.ts';
import type { FaultId } from '../machine/faults.ts';
import { createServer, type Order, type OrderRequest, type Reply } from './server.ts';

let server = createServer(rulesFor(null));
let started: Promise<'network' | 'direct'> | undefined;

/** Starts a fresh machine, with one fault planted or none. */
export const plant = (fault: FaultId | null) => {
  server = createServer(rulesFor(fault));
};

/**
 * Answers real network requests from a service worker, so there is an API to
 * test without a backend to host. Browsers that block service workers get the
 * same server called directly.
 */
export const startServer = () => (started ??= startWorker());

async function startWorker() {
  if (!('serviceWorker' in navigator)) return 'direct';
  try {
    const [{ setupWorker }, { http, HttpResponse }] = await Promise.all([import('msw/browser'), import('msw/http')]);
    const worker = setupWorker(
      http.post('/api/orders', async ({ request }) => {
        const reply = server.placeOrder((await request.json().catch(() => null)) as Partial<OrderRequest> | null);
        return HttpResponse.json(reply.body, { status: reply.status });
      }),
    );
    return await Promise.race([
      worker.start({ quiet: true, onUnhandledFrame: 'bypass' }).then(() => 'network' as const),
      new Promise<'direct'>((done) => setTimeout(done, 4000, 'direct')),
    ]);
  } catch {
    return 'direct';
  }
}

export async function placeOrder(order: OrderRequest): Promise<{ order?: Order; error?: string }> {
  let reply: Pick<Reply, 'body'>;
  if ((await startServer()) === 'network') {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
    reply = { body: await response.json() };
  } else {
    reply = server.placeOrder(order);
  }
  return 'error' in reply.body ? { error: reply.body.error } : { order: reply.body };
}
