import { useEffect, useRef, useState } from 'react';
import { Cup, Icon } from './components/Icon.tsx';
import { Machine } from './components/Machine.tsx';
import { Note } from './components/Note.tsx';
import { RevealBoard, RevealText, ScoreBoard, ScoreText } from './components/Reveal.tsx';
import { TestsPage } from './components/TestsPage.tsx';
import { firstFault, ROUND_SECONDS, useGame, type Game } from './game.ts';
import { CHECK_ORDER, faultFor, FAULTS, HOUSE_RULES, isFault, type PartId } from './machine/faults.ts';

const PORTFOLIO = 'https://sasankz.vercel.app/';
const CHECKS = CHECK_ORDER.map((id) => HOUSE_RULES[faultFor(id).rule - 1]);
const params = new URLSearchParams(location.search);

function useHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => {
      setHash(location.hash);
      scrollTo(0, 0);
    };
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  return hash;
}

export function App() {
  if (params.has('bench')) return <Bench />;
  return <OutOfOrder />;
}

/** The machine on its own, with the fault named in the URL. This is what the tests open. */
function Bench() {
  const fault = params.get('fault');
  return <main className="bench"><h1 className="sr">Coffee machine test bench</h1><Machine fault={isFault(fault) ? fault : null} /></main>;
}

function OutOfOrder() {
  const testsOpen = useHash() === '#tests';
  const [game, dispatch] = useGame(testsOpen);
  const [hovered, setHovered] = useState<PartId | null>(null);
  const { stage } = game;
  const live = stage === 'playing' || stage === 'taped';
  const fault = live || stage === 'reveal' ? game.deck[game.round] : null;
  const view = live ? game.round : stage;

  useEffect(() => {
    // Braces matter: scrollTo returns a promise in newer browsers, and an effect must not.
    scrollTo(0, 0);
  }, [view]);

  useEffect(() => {
    if (!game.choosing) return;
    const leave = (event: KeyboardEvent) => event.key === 'Escape' && dispatch({ type: 'choose', on: false });
    addEventListener('keydown', leave);
    return () => removeEventListener('keydown', leave);
  }, [game.choosing, dispatch]);

  return (
    <div className="app">
      {testsOpen ? <TestsPage /> : (
        <main className="stage" data-stage={stage}>
          <div className="side">
            {stage === 'intro' && <Intro game={game} onClock={(on) => dispatch({ type: 'clock', on })} onStart={() => dispatch({ type: 'start', first: firstFault() })} />}
            {live && <Playing key={game.round} game={game} />}
            {stage === 'reveal' && <RevealText key={game.round} game={game} onNext={() => dispatch({ type: 'next' })} onFinish={() => dispatch({ type: 'finish' })} />}
            {stage === 'done' && <ScoreText game={game} onAgain={() => dispatch({ type: 'start' })} />}
            {live && <Checks />}
            {live && (
              <div className="note-area" onPointerDown={() => dispatch({ type: 'touch' })}>
                <Note
                  choosing={game.choosing}
                  onPress={() => dispatch({ type: 'choose', on: !game.choosing })}
                  onHover={setHovered}
                  onDrop={(part) => dispatch({ type: 'report', part })}
                />
                <p id="note-help">{game.choosing ? <b>Now press the broken part.</b> : <><b>Found it?</b> Put this note on the broken part.</>}</p>
              </div>
            )}
          </div>
          {stage === 'reveal' ? <RevealBoard key={fault} fault={fault!} />
            : stage === 'done' ? <ScoreBoard game={game} />
            : (
              <Machine
                key={live ? game.round : 'intro'}
                fault={fault}
                choosing={game.choosing}
                hovered={hovered}
                taped={game.taped}
                onChoose={(part) => dispatch({ type: 'report', part })}
                onUse={() => dispatch({ type: 'touch' })}
              />
            )}
        </main>
      )}
      <footer className="floor">
        {game.deck.length > 0 && !testsOpen ? <Stamps game={game} /> : <span />}
        <nav aria-label="More">
          {!testsOpen && <a href="#tests">See the tests <small>(spoilers)</small></a>}
          <a href={PORTFOLIO}>Made by Sasank Kamavarapu</a>
        </nav>
      </footer>
    </div>
  );
}

function Intro({ game, onClock, onStart }: { game: Game; onClock: (on: boolean) => void; onStart: () => void }) {
  return (
    <div className="side-head">
      <h1 className="title">Out of Order</h1>
      <p className="lead">Press Start and I’ll break one part of this machine. You have {ROUND_SECONDS} seconds to find it.</p>
      <ol className="how">
        <li>
          <span className="how-key"><Icon id="latte" /></span>
          <p><b>Use the machine.</b> Pick a latte, pay, press Order.</p>
        </li>
        <li>
          <span className="how-tray"><Icon id="cookie" /></span>
          <p><b>Check what you get.</b> A cookie? That’s wrong.</p>
        </li>
        <li>
          <span className="how-note note" aria-hidden="true">Out of order</span>
          <p><b>Put the note on the broken part.</b> Here, it’s the tray.</p>
        </li>
      </ol>
      <div className="actions">
        <button type="button" className="go" onClick={onStart}>Start</button>
        <label className="check"><input type="checkbox" checked={!game.clock} onChange={(event) => onClock(!event.target.checked)} /> Play without the clock</label>
      </div>
    </div>
  );
}

function Playing({ game }: { game: Game }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const left = Math.max(0, Math.ceil(ROUND_SECONDS - game.elapsed));
  const shown = game.clock ? left : Math.floor(game.elapsed);
  const hint = game.stage === 'taped' ? 'That’s the one!'
    : game.clock && !game.started ? 'Try these. The clock starts when you do.'
    : 'Try these until something goes wrong.';

  return (
    <div className="side-head side-playing">
      <h1 ref={heading} tabIndex={-1}><small>Round {game.round + 1} of {FAULTS.length}</small> Find the broken part</h1>
      <p className="timer" role="timer" data-low={(game.clock && left <= 10) || undefined} aria-label={game.clock ? `${left} seconds left` : `${shown} seconds so far`}>
        {Math.floor(shown / 60)}:{String(shown % 60).padStart(2, '0')}
      </p>
      <div className="goal">
        {!game.feedback && <p>{hint}</p>}
        <p className="feedback" aria-live="polite">{game.feedback}</p>
      </div>
    </div>
  );
}

const Checks = () => (
  <section className="checks" aria-label="Things to try" tabIndex={0}>
    <p className="checks-head" aria-hidden="true"><span>Do this</span><span>It should</span></p>
    <ol>
      {CHECKS.map(({ action, expected }) => (
        <li key={action}><b>{action}</b> <span><i>It should </i>{expected}</span></li>
      ))}
    </ol>
  </section>
);

function Stamps({ game }: { game: Game }) {
  return (
    <ol className="stamps" aria-label="Rounds">
      {game.deck.map((fault, index) => {
        const result = game.results[index];
        const state = result ? (result.found ? 'found' : 'missed') : index === game.round && game.stage !== 'done' ? 'now' : 'later';
        const label = { found: 'found', missed: 'not found', now: 'playing now', later: 'to come' }[state];
        return (
          <li key={fault} data-state={state}>
            {state === 'found' ? <Cup /> : <span aria-hidden="true">{state === 'missed' ? '×' : index + 1}</span>}
            <span className="sr">Round {index + 1}: {label}</span>
          </li>
        );
      })}
    </ol>
  );
}
