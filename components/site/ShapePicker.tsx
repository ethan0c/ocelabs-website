'use client';

import { useSyncExternalStore } from 'react';
import { SHAPES, getShape, onShape, setShape } from '@/lib/shapes';

/** The hero's project list. Pointing at a name turns the shape into that project. */
export default function ShapePicker() {
  const current = useSyncExternalStore(onShape, getShape, () => 0);

  return (
    <div className="s-pick">
      <div className="s-mono s-mute s-pick-head">
        <span>Every project gets its own shape</span>
        <span aria-live="polite">
          {String(current).padStart(2, '0')} / {SHAPES[current].name}
        </span>
      </div>
      <ul>
        {SHAPES.slice(1).map((s, j) => {
          const pick = () => setShape(j + 1, true);
          return (
            <li key={s.name}>
              <button type="button" aria-pressed={current === j + 1} onMouseEnter={pick} onFocus={pick} onClick={pick}>
                <i>{String(j + 1).padStart(2, '0')}</i>
                {s.name}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
