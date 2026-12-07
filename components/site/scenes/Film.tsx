'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

/*
 * AxDflicks, the way their site opens: a strip of film runs through, slows,
 * and stops on one of their photos. Their leader runs up a dark screen; here
 * it runs across, the way their closeup strip runs on a phone. The leader
 * with their name on its red label sits in the middle for a beat, then the
 * film runs past at an easy pace through their strongest frames, in the
 * order their wall shows them, each with its frame code under it. It stops on
 * a different photo each time the spine opens.
 *
 * Transform only, so it runs on the compositor. With reduced motion the film
 * is simply there, stopped.
 */

/** The first twelve of their wall (WALL, graded, in the AxDflicks repo), and where each crop centres. */
const FRAMES = [
  { code: 'ST01', at: '32% 50%' },
  { code: 'PT08' },
  { code: 'PT01' },
  { code: 'ED01' },
  { code: 'ST03', at: '50% 15%' },
  { code: 'ED02' },
  { code: 'ST02', at: '50% 0%' },
  { code: 'PT02' },
  { code: 'ST05' },
  { code: 'ED03', at: '50% 0%' },
  { code: 'ST04', at: '50% 55%' },
  { code: 'ED04' },
];
/**
 * Blank film at the head, the leader with their name, the frames, and the first
 * few again, so the film still fills a wide panel past the last stop.
 */
const BLANK = 'blank';
const LEADER = 'leader';
const RUN = [BLANK, BLANK, LEADER, ...FRAMES, ...FRAMES.slice(0, 8)] as const;
/** Where the leader sits, in the middle, before the film runs. */
const LEADER_AT = RUN.indexOf(LEADER);
/** Where it may stop: far enough in to be a proper roll, never the leader or the spares. */
const STOPS = [8, 9, 10, 11, 12, 13];

export default function Film({ on }: { on: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [stop, setStop] = useState<number | null>(null);
  const [landed, setLanded] = useState(false);
  const last = useRef<number | null>(null);

  // Rolls once the visitor can see it, not while it is still below the fold.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    // Closed: back to the head (the CSS waits for the panel to fade before it snaps back).
    if (!on || !seen) {
      const raf = requestAnimationFrame(() => {
        setStop(null);
        setLanded(false);
      });
      return () => cancelAnimationFrame(raf);
    }
    const pick = STOPS.filter((i) => i !== last.current);
    const i = pick[Math.floor(Math.random() * pick.length)];
    last.current = i;
    // A frame at the head first, then the roll, so the transition has somewhere to run from.
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const raf = requestAnimationFrame(() => {
      setStop(i);
      if (still) setLanded(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [on, seen]);

  return (
    <div className="sc-film" ref={box} aria-hidden="true">
      <div
        className="sc-film-strip"
        data-rolled={stop !== null}
        style={{ '--i': stop ?? 0, '--run': stop === null ? 0 : stop - LEADER_AT } as React.CSSProperties}
        onTransitionEnd={(e) => e.target === e.currentTarget && stop !== null && setLanded(true)}
      >
        {RUN.map((f, i) =>
          f === BLANK ? (
            <span key={i} className="sc-film-cell" />
          ) : f === LEADER ? (
            <span key={i} className="sc-film-cell sc-film-leader">
              <b>axdflicks</b>
            </span>
          ) : (
            <span key={i} className="sc-film-cell" data-picked={landed && i === stop}>
              <Image
                src={`/work/axdflicks/${f.code.toLowerCase()}.webp`}
                alt=""
                width={600}
                height={900}
                // Exported at the size they show (900px on the long side), and served as they are: the
                // optimiser's default quality softened the grain of their photographs.
                unoptimized
                style={'at' in f ? { objectPosition: f.at } : undefined}
              />
              <small>{f.code}</small>
            </span>
          ),
        )}
      </div>
    </div>
  );
}
