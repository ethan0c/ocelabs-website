'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { SHAPES } from '@/lib/shapes';

// three.js and the mark load only on the client, after the page.
const QuoteMark = dynamic(() => import('./QuoteMark'), { ssr: false });

export type Quote = { quote: string; who: string; what: string };

/* How long a quote stays up before the next: a beat, then time to read it. */
const stay = (q: Quote) => 4000 + q.quote.length * 60;

/* The quote mark's colour: the most vivid of the client's project colours
   (their shape's, in lib/shapes.ts), found by the client's name at the end of
   the credit ("Founder, Helthy"). Pearl for a client without one yet. */
const chroma = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255];
  return Math.max(...c) - Math.min(...c);
};
const tintFor = (q: Quote) => {
  const shape = SHAPES.find((s, i) => i > 0 && q.who.endsWith(s.name));
  if (!shape) return '#e9e7e4';
  return [shape.a, shape.b, shape.c].sort((x, y) => chroma(y) - chroma(x))[0];
};

/**
 * What clients said, one at a time: the quote set large, and an index under
 * it to pick whose, like the hero's project list. Every quote shares one
 * cell, so the stage is as tall as the longest and nothing below it moves
 * when they change. The whole section fits on one screen.
 *
 * While it is in view it walks through the quotes by itself, pausing while
 * the pointer or focus is on it. It stops for good once someone picks a
 * name. It doesn't walk with reduced motion.
 *
 * Beside the words, a quote mark in lacquer takes on the colour of
 * whoever is speaking (QuoteMark).
 *
 * The first quote comes in the same way a picked one does, the first time
 * the section is in view (CSS, on <html data-motion>, so nothing is hidden
 * without script).
 */
export default function Words({ words }: { words: Quote[] }) {
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  // Set the first time it comes into view: the first quote rises in then.
  const [shown, setShown] = useState(false);
  const [picked, setPicked] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setSeen(e.isIntersecting);
        if (e.isIntersecting) setShown(true);
      },
      // The same edge as the site's entrances (Motion.tsx): in view once it is past the bottom eighth of the screen.
      { rootMargin: '0px 0px -12% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (picked || held || !seen) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setAt((i) => (i + 1) % words.length), stay(words[at]));
    return () => clearTimeout(t);
  }, [at, picked, held, seen, words]);

  return (
    <div
      ref={root}
      className="s-words-body"
      data-shown={shown || undefined}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false);
      }}
    >
      <div className="s-words-slot">
        <QuoteMark tint={tintFor(words[at])} />
      </div>

      <div className="s-words-stage">
        {words.map((w, i) => (
          <figure key={w.quote} id={`words-${i}`} data-on={i === at} aria-hidden={i !== at} inert={i !== at}>
            {/* Not split into lines like the statements: the hanging quote mark would push every line under its mask. */}
            <blockquote>
              <p>&ldquo;{w.quote}&rdquo;</p>
            </blockquote>
            <figcaption className="sr-only">
              {w.who}, {w.what}
            </figcaption>
          </figure>
        ))}
      </div>

      <ul className="s-words-who" data-in="rows">
        {words.map((w, i) => (
          <li key={w.quote}>
            <button
              type="button"
              aria-pressed={i === at}
              aria-controls={`words-${i}`}
              onClick={() => {
                setPicked(true);
                setAt(i);
              }}
            >
              <i>{String(i + 1).padStart(2, '0')}</i>
              <span>{w.who}</span>
              <span className="s-mute">{w.what}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
