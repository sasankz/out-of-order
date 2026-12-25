import { useState } from 'react';
import { evidence, caught } from '../evidence/index.ts';
import { FAULTS, HOUSE_RULES } from '../machine/faults.ts';
import { Code } from './Code.tsx';

const LAYERS: Record<string, string> = {
  Screen: 'Press the buttons like a customer',
  API: 'Talk to the order API directly',
  Rules: 'Try hundreds of random orders',
  Access: 'Keyboard and screen reader checks',
};

export function TestsPage() {
  const [open, setOpen] = useState<string | null>(null);
  const caughtFaults = FAULTS.filter((fault) => evidence.tests.some((test) => caught(fault.id, test.id)));
  const ranAt = new Date(evidence.ranAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <main className="tests">
      <header>
        <a className="quiet" href="#play">Back to the machine</a>
        <h1>How the tests catch them</h1>
        <p className="lead">
          Every test runs nine times: once on the working machine, then once for each fault. When a test fails on a broken machine, it has done its job.
        </p>
        <dl className="race">
          <div><dt>Faults caught</dt><dd>{caughtFaults.length} of {FAULTS.length}</dd></div>
          <div><dt>Tests</dt><dd>{evidence.tests.length}</dd></div>
          <div><dt>Last run</dt><dd>{ranAt}</dd></div>
        </dl>
      </header>

      <div className="grid-scroll" tabIndex={0} role="region" aria-label="Every test against every fault">
        <table className="matrix">
          <thead>
            <tr>
              <th scope="col">Press a test to read it</th>
              <th scope="col">Working</th>
              {FAULTS.map((fault) => <th key={fault.id} scope="col">{fault.name}</th>)}
            </tr>
          </thead>
          {Object.entries(LAYERS).map(([layer, about]) => (
            <tbody key={layer}>
              <tr className="layer"><th scope="rowgroup" colSpan={FAULTS.length + 2}><b>{layer}</b> {about}</th></tr>
              {evidence.tests.filter((test) => test.layer === layer).map((test) => (
                <Rows key={test.id} id={test.id} open={open === test.id} onToggle={() => setOpen(open === test.id ? null : test.id)} />
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <p className="key-line"><Mark failed={false} /> Passed <Mark failed /> Failed, so it caught the fault</p>
    </main>
  );
}

function Rows({ id, open, onToggle }: { id: string; open: boolean; onToggle: () => void }) {
  const test = evidence.tests.find((candidate) => candidate.id === id)!;
  const rule = test.rule ? HOUSE_RULES[test.rule - 1] : null;
  return (
    <>
      <tr>
        <th scope="row"><button type="button" aria-expanded={open} onClick={onToggle}>{test.title}</button></th>
        <td><Mark failed={evidence.outcomes.working[id]?.ok === false} /></td>
        {FAULTS.map((fault) => <td key={fault.id}><Mark failed={caught(fault.id, id)} /></td>)}
      </tr>
      {open && (
        <tr className="opened">
          <td colSpan={FAULTS.length + 2}>
            <p>{rule && <><b>Rule {test.rule}.</b> {rule.action}. It should {rule.expected}. </>}<span>{test.file}</span></p>
            <Code source={test.code} />
          </td>
        </tr>
      )}
    </>
  );
}

const Mark = ({ failed }: { failed: boolean }) => (
  <span className="mark" data-failed={failed || undefined}>
    {failed ? <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 6l8 8M14 6l-8 8" /></svg> : null}
    <span className="sr">{failed ? 'Failed' : 'Passed'}</span>
  </span>
);
