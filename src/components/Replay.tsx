import { useEffect, useState } from 'react';
import { evidence } from '../evidence/index.ts';
import type { FaultId } from '../machine/faults.ts';

const MOVE_MS = 550;
const LOOK_MS = 850;

/** Plays back the pictures taken while the real test ran, with the pointer drawn on top. */
export function Replay({ fault }: { fault: FaultId }) {
  const replay = evidence.replays[fault];
  const last = replay ? replay.frames.length - 1 : 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Even beats show a finished step. Odd beats move the pointer to the next one.
  const [beat, setBeat] = useState(still ? last * 2 : 0);

  useEffect(() => {
    if (still || beat >= last * 2) return;
    const timer = setTimeout(() => setBeat(beat + 1), beat % 2 ? MOVE_MS : LOOK_MS);
    return () => clearTimeout(timer);
  }, [beat, last, still]);

  if (!replay) return null;

  const shown = Math.floor(beat / 2);
  const next = replay.frames[Math.ceil(beat / 2)];
  const target = next.target;

  return (
    <section className="replay" aria-label="Replay of the test">
      <div className="film" style={{ aspectRatio: `${replay.width} / ${replay.height}` }}>
        {replay.frames.map((frame, index) => (
          <img key={frame.src} src={`${import.meta.env.BASE_URL}${frame.src}`} alt="" data-shown={index === shown || undefined} width={replay.width} height={replay.height} />
        ))}
        {target && next.ok && (
          <span className="pointer" data-down={beat % 2 === 0 || undefined} style={{ left: `${(target[0] + target[2] / 2) * 100}%`, top: `${(target[1] + target[3] / 2) * 100}%` }} />
        )}
        {target && !next.ok && beat % 2 === 0 && (
          <span className="spotlight" style={{ left: `${target[0] * 100}%`, top: `${target[1] * 100}%`, width: `${target[2] * 100}%`, height: `${target[3] * 100}%` }} />
        )}
      </div>
      <ol className="steps">
        {replay.frames.map((frame, index) => (
          <li key={frame.src}>
            <button type="button" aria-current={index === shown ? 'step' : undefined} data-failed={!frame.ok || undefined} onClick={() => setBeat(index * 2)}>
              {frame.label}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
