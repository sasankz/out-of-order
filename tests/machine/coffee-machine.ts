import { expect, test as base, type Locator, type Page } from '@playwright/test';
import type { Order, OrderRequest } from '../../src/api/server.ts';
import { rupees } from '../../src/machine/menu.ts';
import { Camera } from './camera.ts';

/** The coffee machine as a customer sees it. */
export class CoffeeMachine {
  readonly page: Page;
  readonly notice: Locator;
  readonly total: Locator;
  readonly paid: Locator;
  readonly change: Locator;
  readonly served: Locator;
  private readonly camera?: Camera;

  constructor(page: Page, camera?: Camera) {
    this.page = page;
    this.camera = camera;
    this.notice = page.getByTestId('notice');
    this.total = page.getByTestId('total');
    this.paid = page.getByTestId('paid');
    this.change = page.getByTestId('change');
    this.served = page.getByTestId('tray').getByRole('listitem');
  }

  async open(fault: string) {
    await this.page.goto(`/?bench&fault=${fault}`);
    await this.page.locator('html[data-api=network]').waitFor({ state: 'attached' });
    await this.camera?.shoot('Open the machine');
  }

  button(name: string) {
    return this.page.getByRole('button', { name: new RegExp(`^${name}`) });
  }

  async pick(...names: string[]) {
    for (const name of names) await this.press(`Press ${name}`, this.button(name));
  }

  async insert(...amounts: number[]) {
    for (const amount of amounts) await this.press(`Insert ${rupees(amount)}`, this.button(`Insert ${rupees(amount)}$`));
  }

  async useLoyaltyCard() {
    await this.press('Use the loyalty card', this.button('Loyalty card'));
  }

  async order() {
    await this.press('Press Order', this.button('Order'));
  }

  async orderTwice() {
    await this.press('Press Order twice', this.button('Order'), (button) => button.dblclick());
  }

  async cancel() {
    await this.press('Press Cancel', this.button('Cancel'));
  }

  /** Sends an order straight to the API, past the buttons. */
  post(request: Partial<OrderRequest>): Promise<{ status: number; body: Order & { error?: string } }> {
    return this.page.evaluate(async (body) => {
      const response = await fetch('/api/orders', { method: 'POST', body: JSON.stringify(body) });
      return { status: response.status, body: await response.json() };
    }, request);
  }

  private press(label: string, button: Locator, action = (target: Locator) => target.click()) {
    return base.step(label, async () => {
      const target = this.camera && (await this.camera.measure(button));
      await action(button);
      await this.camera?.shoot(label, target);
    });
  }
}

/** Every test gets an open machine. The fault, if any, comes from the project running it. */
export const test = base.extend<{ fault: string; record: boolean; machine: CoffeeMachine }>({
  fault: ['', { option: true }],
  record: [false, { option: true }],
  machine: async ({ page, fault, record }, use, info) => {
    const camera = record ? new Camera(page, fault) : undefined;
    const machine = new CoffeeMachine(page, camera);
    await machine.open(fault);
    await use(machine);
    await camera?.finish(info);
  },
});

/** Ties a test to the house rule it checks. */
export const rule = (number: number) => ({ annotation: { type: 'rule', description: String(number) } });

export { expect };
