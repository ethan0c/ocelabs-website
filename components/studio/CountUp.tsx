'use client';

import { useEffect, useRef, useState } from 'react';

const FORMATS = {
  usd: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }),
  int: new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }),
};

/**
 * A number that runs to its new value instead of jumping, so a change on the
 * quote is seen as a change. With reduced motion it just shows the value.
 * Server pages pass a format name; functions can't cross to the client.
 */
export default function CountUp({
  value,
  format = 'int',
  suffix = '',
  ms = 450,
  start,
}: {
  value: number;
  /** Run up from this on first show (a dashboard tile from 0). Default: show the value as is. */
  start?: number;
  format?: keyof typeof FORMATS;
  suffix?: string;
  ms?: number;
}) {
  const [shown, setShown] = useState(start ?? value);
  const from = useRef(start ?? value);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    const begin = from.current;
    if (begin === value) return;
    // With reduced motion the first frame lands on the value.
    const span = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = span ? Math.min(1, (t - t0) / span) : 1;
      // Ease out: fast at first, settling on the number.
      const eased = 1 - Math.pow(1 - p, 3);
      const v = begin + (value - begin) * eased;
      from.current = v;
      setShown(v);
      if (p < 1) frame.current = requestAnimationFrame(tick);
      else from.current = value;
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [value, ms]);

  return (
    <span className="countup" aria-label={`${FORMATS[format].format(value)}${suffix}`}>
      <span aria-hidden="true">
        {FORMATS[format].format(Math.round(shown))}
        {suffix}
      </span>
    </span>
  );
}
