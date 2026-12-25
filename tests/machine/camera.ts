import { mkdir, writeFile } from 'node:fs/promises';
import type { Locator, Page, TestInfo } from '@playwright/test';
import type { Frame } from '../../src/evidence/index.ts';
import { expectedAndGot } from './failure.ts';

/** Photographs each step of a test, for the replays shown in the game. */
export class Camera {
  private readonly page: Page;
  private readonly name: string;
  private readonly frames: Frame[] = [];

  constructor(page: Page, name: string) {
    this.page = page;
    this.name = name;
  }

  async measure(target: Locator): Promise<Frame['target']> {
    const box = (await target.boundingBox())!;
    const { width, height } = this.page.viewportSize()!;
    return [box.x / width, box.y / height, box.width / width, box.height / height];
  }

  async shoot(label: string, target: Frame['target'] = null, ok = true) {
    await this.page.locator('.machine:not([data-phase=making])').waitFor();
    const file = `replays/${this.name}-${this.frames.length}.png`;
    await mkdir('public/replays', { recursive: true });
    await this.page.screenshot({ path: `public/${file}`, animations: 'disabled' });
    this.frames.push({ src: file, label, target, ok });
  }

  /** Ends on the assertion that failed, pointing at the part it was looking at. */
  async finish(info: TestInfo) {
    const message = info.error?.message ?? '';
    const { expected, got } = expectedAndGot(message);
    const looked = /getByTestId\('([^']+)'\)/.exec(message)?.[1];
    if (expected && looked) {
      const part = this.page.locator('[data-part]', { has: this.page.getByTestId(looked) });
      await this.shoot(`Expected ${expected}, got ${got}`, await this.measure(part), false);
    }
    const { width, height } = this.page.viewportSize()!;
    await mkdir('.evidence/replays', { recursive: true });
    await writeFile(`.evidence/replays/${this.name}.json`, JSON.stringify({ width, height, frames: this.frames }));
  }
}
