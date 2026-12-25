import { defineConfig } from '@playwright/test';
import { FAULTS } from './src/machine/faults.ts';

const evidence = Boolean(process.env.EVIDENCE);
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default defineConfig<{ fault: string; record: boolean }>({
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: evidence ? '70%' : undefined,
  reporter: evidence ? [['json', { outputFile: '.evidence/browser.json' }]] : [['list']],
  outputDir: '.evidence/output',
  expect: { timeout: 2500 },
  use: {
    baseURL: 'http://localhost:4173',
    // Set PW_CHANNEL=chrome to use an installed Chrome instead of Playwright's own.
    channel: process.env.PW_CHANNEL,
    viewport: { width: 900, height: 660 },
  },
  webServer: { command: 'npm run preview', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'working', testDir: 'tests/machine' },
    ...(evidence
      ? [
          // The same tests again on each broken machine. They are meant to fail there.
          ...FAULTS.map(({ id }) => ({ name: id, testDir: 'tests/machine', use: { fault: id } })),
          // One failing test per fault, photographed step by step.
          ...FAULTS.map(({ id, caughtBy }) => ({
            name: `replay-${id}`,
            testDir: 'tests/machine',
            grep: new RegExp(escaped(caughtBy)),
            use: { fault: id, record: true, deviceScaleFactor: 1.5 },
          })),
        ]
      : [{ name: 'game', testDir: 'tests/game', use: { viewport: { width: 1280, height: 760 } } }]),
  ],
});
