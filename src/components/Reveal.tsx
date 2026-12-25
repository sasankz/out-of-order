import { useEffect, useRef } from 'react';
import { evidence, caught, seconds } from '../evidence/index.ts';
import type { Game } from '../game.ts';
import { faultFor, type FaultId } from '../machine/faults.ts';
import { Code } from './Code.tsx';
import { Replay } from './Replay.tsx';

export const starTest = (fault: FaultId) =>
  evidence.tests.find((test) => test.layer === 'Screen' && test.title === faultFor(fault).caughtBy);

export const testSeconds = (fault: FaultId) => {
  const test = starTest(fault);
  return test ? evidence.outcomes[fault][test.id].ms / 1000 : null;
};

function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return ref;
}

export function RevealText({ game, onNext, onFinish }: { game: Game; onNext: () => void; onFinish: () => void }) {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  const result = game.results[game.round];
  const fault = faultFor(result.fault);
  const tester = testSeconds(result.fault);
  const last = game.round + 1 === game.deck.length;

  return (
    <div className="side-head">
      <h1 ref={heading} tabIndex={-1}>{result.found ? 'You found it' : 'Time’s up'}</h1>
      <p className="lead">{fault.story}</p>
      <dl className="race">
        <div><dt>You</dt><dd>{result.found ? seconds(result.seconds) : 'Not found'}</dd></div>
        {tester !== null && <div><dt>My test</dt><dd>{seconds(tester)}</dd></div>}
      </dl>
      <p><b>Tester’s tip.</b> {fault.lesson}</p>
      <div className="actions">
        <button type="button" className="go" onClick={onNext}>{last ? 'See your score' : 'Next round'}</button>
        {!last && <button type="button" className="quiet" onClick={onFinish}>Stop here</button>}
      </div>
    </div>
  );
}

export function RevealBoard({ fault: id }: { fault: FaultId }) {
  const fault = faultFor(id);
  const star = starTest(id);
  if (!star) return null;
  const outcome = evidence.outcomes[id][star.id];
  const failed = evidence.tests.filter((test) => caught(id, test.id)).length;

  return (
    <div className="board">
      <Replay fault={id} />
      <section className="receipt" aria-label="Test report">
        <h2>Test report</h2>
        <ul>
          {evidence.tests.filter((test) => test.layer === 'Screen').map((test) => (
            <li key={test.id} data-failed={caught(id, test.id) || undefined}>
              <span>{test.title}</span> <b>{caught(id, test.id) ? 'Fail' : 'Pass'}</b>
            </li>
          ))}
        </ul>
        <dl>
          <div><dt>Expected</dt><dd>{outcome.expected}</dd></div>
          <div><dt>Got</dt><dd>{outcome.got}</dd></div>
        </dl>
        <p>{failed} of {evidence.tests.length} tests failed, so the fault was caught.</p>
      </section>
      <section className="source" aria-label="The test that caught it">
        <Code source={star.code} />
        <p className="diff">
          <span>Broken <code>{fault.broken}</code></span>
          <span>Fixed <code>{fault.works}</code></span>
        </p>
      </section>
    </div>
  );
}

export function ScoreText({ game, onAgain }: { game: Game; onAgain: () => void }) {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  const found = game.results.filter((result) => result.found).length;
  return (
    <div className="side-head">
      <h1 ref={heading} tabIndex={-1}>You found {found} of {game.results.length}</h1>
      <p className="lead">My tests catch all eight, every time they run. That’s the point of them.</p>
      <div className="actions">
        <button type="button" className="go" onClick={onAgain}>Play again</button>
        <a className="quiet" href="#tests">See how the tests work</a>
      </div>
    </div>
  );
}

export function ScoreBoard({ game }: { game: Game }) {
  return (
    <section className="receipt receipt-wide" aria-label="Your score">
      <table>
        <thead><tr><th scope="col">Fault</th><th scope="col">You</th><th scope="col">My test</th></tr></thead>
        <tbody>
          {game.results.map((result) => {
            const tester = testSeconds(result.fault);
            return (
              <tr key={result.fault}>
                <th scope="row">{faultFor(result.fault).name}</th>
                <td data-missed={!result.found || undefined}>{result.found ? seconds(result.seconds) : 'Not found'}</td>
                <td>{tester === null ? '' : seconds(tester)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
