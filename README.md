# Out of Order

A coffee machine with one thing wrong. Find it in 60 seconds, then watch the automated test that catches the same fault.

It is a game about testing, and the tests behind it are real. Eight faults can be planted in the machine. Every test runs on the working machine and on all eight broken ones, and the site shows the results.

## Run it

```bash
npm install
npm run dev
```

## Test it

```bash
npx playwright install chromium   # once
npm run build
npm test                          # the working machine, and the game
npm run evidence                  # every test on all nine machines, about a minute
```

To use an installed Chrome instead of downloading Chromium, set `PW_CHANNEL=chrome`.

`npm run evidence` fails if:

- the working machine fails any test
- a fault gets past the suite
- a test that claims to check a rule still passes when that rule is broken

It also rewrites `src/evidence/evidence.json` and the pictures in `public/replays`. The game and the test grid show only what is in those files, so run it again after changing a test or the machine, and commit the result.

## How it fits together

| Where | What |
|---|---|
| `src/machine/rules.ts` | The eight house rules. Each fault breaks exactly one line here. |
| `src/machine/faults.ts` | The rules as "do this, it should do that" checks, which is the list players work through. Also what each fault is, where it shows, and which test should catch it. |
| `src/api/server.ts` | The order API. Mock Service Worker answers real network requests with it, so there is no backend. |
| `src/game.ts` | Rounds, clock and scoring. The clock starts on the first press. |
| `tests/machine` | Playwright tests of the screen, the API and accessibility. |
| `tests/logic/rules.test.ts` | Property tests that try hundreds of random orders. |
| `tests/game` | Playwright tests of the game itself. |
| `scripts/evidence.ts` | Runs everything on every machine and records what happened. |

Useful addresses: `/?play=short-change` starts with a chosen fault, and `/?bench&fault=short-change` opens the machine on its own, which is what the tests use.

Built with React, TypeScript and Vite. It is a static site, so any static host will do.
