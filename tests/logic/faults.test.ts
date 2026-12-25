import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { play, ROUND_SECONDS, WRONG_COSTS, type Game } from '../../src/game.ts';
import { CHECK_ORDER, FAULTS, HOUSE_RULES } from '../../src/machine/faults.ts';

const source = readFileSync('src/machine/rules.ts', 'utf8');
const start = (clock = true) =>
  play({ stage: 'intro', deck: [], round: 0, results: [], clock, started: false, elapsed: 0, choosing: false, taped: null, feedback: '' } satisfies Game, { type: 'start', first: 'short-change' });

test('each house rule has exactly one fault', () => {
  expect(FAULTS.map((fault) => fault.rule)).toEqual(HOUSE_RULES.map((_, index) => index + 1));
});

test('the list of things to try covers every fault once', () => {
  expect([...CHECK_ORDER].sort()).toEqual(FAULTS.map((fault) => fault.id).sort());
});

test('the first round is always found by one of the first three checks', () => {
  const openers = Array.from({ length: 200 }, () => play(start(), { type: 'start' }).deck[0]);
  expect(new Set(openers)).toEqual(new Set(CHECK_ORDER.slice(0, 3)));
});

test.each(FAULTS)('the fix shown for "$name" is the real code', ({ id, works, broken }) => {
  const line = source.split('\n').find((candidate) => candidate.includes(`is('${id}')`))!;
  expect(line).toContain(works);
  expect(line).toContain(broken);
});

test('a game deals all eight faults once, opening with the one asked for', () => {
  const { deck } = start();
  expect(deck[0]).toBe('short-change');
  expect([...deck].sort()).toEqual(FAULTS.map((fault) => fault.id).sort());
});

test('a wrong guess costs time and the round goes on', () => {
  const game = play(start(), { type: 'report', part: 'tray' });
  expect(game).toMatchObject({ stage: 'playing', elapsed: WRONG_COSTS, results: [] });
});

test('a wrong guess is free without the clock', () => {
  expect(play(start(false), { type: 'report', part: 'tray' }).elapsed).toBe(0);
});

test('the right part ends the round', () => {
  const game = play(play(start(), { type: 'tick', seconds: 12 }), { type: 'report', part: 'change' });
  expect(game).toMatchObject({ stage: 'taped', taped: 'change', results: [{ fault: 'short-change', found: true, seconds: 12 }] });
});

test('the round ends when the time is up', () => {
  const game = play(start(), { type: 'tick', seconds: ROUND_SECONDS });
  expect(game).toMatchObject({ stage: 'reveal', results: [{ found: false, seconds: ROUND_SECONDS }] });
});

test('there is no time limit without the clock', () => {
  expect(play(start(false), { type: 'tick', seconds: 999 }).stage).toBe('playing');
});
