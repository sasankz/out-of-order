/**
 * Runs every test on the working machine and on each of the eight broken ones,
 * then writes what happened to src/evidence/evidence.json. The game and the
 * test grid only ever show what is in that file.
 *
 * Fails if the working machine fails a test, if a fault gets past the suite, or
 * if a test that claims to check a rule still passes when that rule is broken.
 */
import { spawn } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import type { Evidence, Outcome } from '../src/evidence/index.ts';
import { FAULTS } from '../src/machine/faults.ts';
import { expectedAndGot } from '../tests/machine/failure.ts';

const MACHINES = ['working', ...FAULTS.map((fault) => fault.id)];
const LAYERS: Record<string, string> = { 'screen.spec.ts': 'Screen', 'api.spec.ts': 'API', 'access.spec.ts': 'Access' };
const RULES_TESTS = 'tests/logic/rules.test.ts';

const run = (command: string, env: Record<string, string> = {}) =>
  new Promise<number>((done) => {
    const child = spawn(command, { shell: true, env: { ...process.env, ...env }, stdio: ['ignore', 'ignore', 'inherit'] });
    child.on('close', (code) => done(code ?? 1));
  });

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

/** The source of one test, from its title to its closing line. */
function sourceOf(file: string, title: string) {
  const lines = readFileSync(file, 'utf8').split('\n');
  const start = lines.findIndex((line) => line.startsWith(`test('${title}'`));
  const end = lines.indexOf('});', start);
  return { code: lines.slice(start, end + 1).join('\n'), above: lines[start - 1] ?? '' };
}

rmSync('.evidence', { recursive: true, force: true });
rmSync('public/replays', { recursive: true, force: true });

if (await run('npx vite build')) process.exit(1);
await Promise.all([
  run('npx playwright test', { EVIDENCE: '1' }),
  ...MACHINES.map((machine) =>
    run(`npx vitest run ${RULES_TESTS} --reporter=json --outputFile=.evidence/rules-${machine}.json`, { FAULT: machine === 'working' ? '' : machine }),
  ),
]);

const evidence: Evidence = { ranAt: new Date().toISOString(), tests: [], outcomes: {}, replays: {} };

function record(machine: string, layer: string, title: string, file: string, rule: number | null, outcome: Outcome) {
  const id = `${layer}: ${title}`;
  if (!evidence.tests.some((test) => test.id === id))
    evidence.tests.push({ id, layer, title, rule, file, code: sourceOf(file, title).code });
  (evidence.outcomes[machine] ??= {})[id] = outcome;
}

interface Suite {
  suites?: Suite[];
  specs?: { title: string; file: string; line: number; tests: { projectName: string; annotations: { type: string; description?: string }[]; results: { status: string; duration: number; error?: { message: string } }[] }[] }[];
}

const specsIn = (suite: Suite): NonNullable<Suite['specs']> => [...(suite.specs ?? []), ...(suite.suites ?? []).flatMap(specsIn)];

const specs = specsIn(read('.evidence/browser.json')).sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
for (const spec of specs) {
  const file = `tests/machine/${basename(spec.file)}`;
  for (const { projectName, annotations, results } of spec.tests) {
    if (projectName.startsWith('replay-')) continue;
    const { status, duration, error } = results[0];
    const rule = Number(annotations.find((note) => note.type === 'rule')?.description) || null;
    const ok = status === 'passed';
    record(projectName, LAYERS[basename(file)], spec.title, file, rule, { ok, ms: duration, ...(ok ? {} : expectedAndGot(error?.message ?? '')) });
  }
}

for (const machine of MACHINES) {
  for (const { title, status, duration } of read(`.evidence/rules-${machine}.json`).testResults[0].assertionResults) {
    const rule = Number(/Rule (\d)/.exec(sourceOf(RULES_TESTS, title).above)?.[1]) || null;
    record(machine, 'Rules', title, RULES_TESTS, rule, { ok: status === 'passed', ms: Math.round(duration ?? 0) });
  }
}

for (const { id } of FAULTS) evidence.replays[id] = read(`.evidence/replays/${id}.json`);

writeFileSync('src/evidence/evidence.json', `${JSON.stringify(evidence, null, 1)}\n`);

const problems: string[] = [];
const failures = (machine: string) => evidence.tests.filter((test) => !evidence.outcomes[machine][test.id].ok);
for (const test of failures('working')) problems.push(`The working machine failed "${test.id}"`);

console.log(`${evidence.tests.length} tests on ${MACHINES.length} machines\n`);
for (const fault of FAULTS) {
  const failed = failures(fault.id);
  console.log(`${fault.name.padEnd(20)} ${failed.map((test) => test.id).join(' | ') || 'NOT CAUGHT'}`);
  if (!failed.some((test) => test.layer === 'Screen' && test.title === fault.caughtBy)) problems.push(`"${fault.caughtBy}" did not catch ${fault.id}`);
  for (const test of evidence.tests)
    if (test.rule === fault.rule && !failed.includes(test)) problems.push(`"${test.id}" claims to check rule ${fault.rule} but passes when it is broken`);
  for (const test of failed) if (test.rule !== fault.rule) problems.push(`"${test.id}" checks rule ${test.rule} but failed on ${fault.id}, which breaks rule ${fault.rule}`);
}

if (problems.length) {
  console.error(`\n${problems.join('\n')}`);
  process.exit(1);
}
console.log('\nThe working machine passed everything, and every fault was caught.');
