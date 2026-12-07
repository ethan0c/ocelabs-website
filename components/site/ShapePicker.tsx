'use client';

import { useSyncExternalStore } from 'react';
import { SHAPES, getShape, onShape, setShape, openWork } from '@/lib/shapes';
import Arrow from './Arrow';

/** The hero's project list. Pointing at a name turns the shape into that project; clicking it opens that project in the work tray below. */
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
              <button
                type="button"
                aria-pressed={current === j + 1}
                aria-label={`${s.name}: see the project`}
                onMouseEnter={pick}
                onFocus={pick}
                onClick={() => {
                  pick();
                  openWork(s.name);
                }}
              >
                <i>{String(j + 1).padStart(2, '0')}</i>
                {s.name}
                {/* It opens the project in the tray below: an arrow says so before the pointer gets there. */}
                <Arrow to="s" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
