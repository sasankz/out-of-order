import { useRef, type PointerEvent } from 'react';
import type { PartId } from '../machine/faults.ts';

interface Props {
  choosing: boolean;
  onPress: () => void;
  onHover: (part: PartId | null) => void;
  onDrop: (part: PartId) => void;
}

const partAt = (x: number, y: number) =>
  document
    .elementsFromPoint(x, y)
    .map((element) => element.closest<HTMLElement>('[data-part]')?.dataset.part as PartId | undefined)
    .find(Boolean) ?? null;

/** Drag it onto a part, or press it and choose one. Both end in the same report. */
export function Note({ choosing, onPress, onHover, onDrop }: Props) {
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const from = start.current;
    if (!from) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (!from.moved && Math.hypot(dx, dy) < 6) return;
    from.moved = true;
    event.currentTarget.style.translate = `${dx}px ${dy}px`;
    event.currentTarget.dataset.dragging = 'true';
    onHover(partAt(event.clientX, event.clientY));
  };

  const release = (event: PointerEvent<HTMLButtonElement>, drop: boolean) => {
    const moved = start.current?.moved;
    start.current = null;
    if (!moved) return;
    dragged.current = true;
    event.currentTarget.style.translate = '';
    delete event.currentTarget.dataset.dragging;
    onHover(null);
    const part = drop ? partAt(event.clientX, event.clientY) : null;
    if (part) onDrop(part);
  };

  return (
    <button
      type="button"
      className="note"
      aria-pressed={choosing}
      aria-describedby="note-help"
      onPointerDown={(event) => {
        if (event.button) return;
        dragged.current = false;
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { x: event.clientX, y: event.clientY, moved: false };
      }}
      onPointerMove={move}
      onPointerUp={(event) => release(event, true)}
      onPointerCancel={(event) => release(event, false)}
      onClick={() => {
        // A drag also ends in a click, which should not count as a press.
        if (dragged.current) dragged.current = false;
        else onPress();
      }}
    >
      Out of order
    </button>
  );
}
