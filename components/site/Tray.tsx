'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { setShape, shapeOf } from '@/lib/shapes';
import Phone from './Phone';

export type TrayItem = {
  name: string;
  desc: string;
  client?: string;
  kind?: string;
  href: string;
  external: boolean;
  /** The words on the way out: the live site's address, or our page about it. */
  link: string;
  shot: string;
  clip?: string;
  phones?: { colors: string[]; screens: { src: string; poster?: string }[] };
  /** The spine's colour, and the type on it (dark or light, whichever reads). */
  pigment: string;
  ink: string;
};

const MOTION = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
const canMove = () => window.matchMedia(MOTION).matches;
const onMotion = (fn: () => void) => {
  const mq = window.matchMedia(MOTION);
  mq.addEventListener('change', fn);
  return () => mq.removeEventListener('change', fn);
};

/**
 * The work as a row of coloured spines, like folders standing in a tray.
 * Pointing at one opens it and closes the rest; it shows the project's
 * screen, what it is and who it was for. On touch screens and small
 * widths a tap opens one instead, and the spines stack.
 *
 * Clips play on fine pointers only, and only in the open spine: on a phone
 * the still is enough, and the recording would come down over cellular.
 */
export default function Tray({ items }: { items: TrayItem[] }) {
  const [open, setOpen] = useState(0);
  const motion = useSyncExternalStore(onMotion, canMove, () => false);
  const shelf = useRef<HTMLDivElement>(null);
  const hover = useRef(false);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (min-width: 801px)');
    const sync = () => (hover.current = fine.matches);
    sync();
    fine.addEventListener('change', sync);
    return () => fine.removeEventListener('change', sync);
  }, []);

  // The shape takes on whichever project is open, once the visitor opens one.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (open >= 0) setShape(shapeOf(items[open].name), true);
  }, [open, items]);

  // Only the open spine plays, and only while the shelf is on screen.
  useEffect(() => {
    const el = shelf.current;
    if (!el || !motion) return;
    const io = new IntersectionObserver(([e]) => {
      for (const v of el.querySelectorAll<HTMLVideoElement>('[data-open="true"] video')) {
        if (e.isIntersecting) void v.play().catch(() => {});
        else v.pause();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [motion, open]);

  const badge = (on: boolean) => document.documentElement.style.setProperty('--cs', on ? '1' : '0');
  useEffect(() => () => badge(false), []);

  return (
    <div className="s-shelf" ref={shelf} style={{ '--n': items.length } as React.CSSProperties}>
      {items.map((p, i) => {
        const on = i === open;
        const no = String(i + 1).padStart(2, '0');
        const go = (children: React.ReactNode, className: string, label?: string) =>
          p.external ? (
            <a className={className} href={p.href} target="_blank" rel="noopener noreferrer" aria-label={label}>
              {children}
            </a>
          ) : (
            <Link className={className} href={p.href} aria-label={label}>
              {children}
            </Link>
          );
        return (
          <article
            key={p.name}
            className="s-spine"
            data-open={on}
            style={{ '--c': p.pigment, '--t': p.ink } as React.CSSProperties}
            onMouseEnter={() => hover.current && setOpen(i)}
          >
            <button
              type="button"
              aria-expanded={on}
              aria-controls={`spine-${i}`}
              onFocus={() => hover.current && setOpen(i)}
              onClick={() => setOpen(on && !hover.current ? -1 : i)}
            >
              <span className="n s-mono">{no}</span>
              <span className="t">{p.name}</span>
            </button>

            <div className="s-spine-panel" id={`spine-${i}`}>
              <div className="s-spine-top s-mono">
                <span>
                  {no} / {String(items.length).padStart(2, '0')}
                </span>
                <span>{p.kind}</span>
              </div>

              <div className="s-spine-art" onMouseEnter={() => badge(true)} onMouseLeave={() => badge(false)}>
                {go(
                  p.phones ? (
                    <span className="s-spine-phones">
                      {p.phones.screens.map(({ src, poster }) => (
                        <Phone key={src}>
                          <Image
                            src={`/work/${poster ?? src}`}
                            alt=""
                            width={660}
                            height={1434}
                            sizes="(max-width: 800px) 36vw, 14vw"
                          />
                          {poster && motion && on && (
                            <video
                              src={`/work/${src}`}
                              muted
                              loop
                              playsInline
                              autoPlay
                              preload="metadata"
                              aria-hidden="true"
                              tabIndex={-1}
                            />
                          )}
                        </Phone>
                      ))}
                    </span>
                  ) : (
                    <span className="s-spine-screen">
                      <Image
                        src={`/work/${p.shot}`}
                        alt=""
                        width={1600}
                        height={1000}
                        sizes="(max-width: 800px) 100vw, 60vw"
                        preload={i === 0}
                      />
                      {p.clip && motion && on && (
                        <video
                          src={`/work/${p.clip}`}
                          muted
                          loop
                          playsInline
                          autoPlay
                          preload="metadata"
                          aria-hidden="true"
                          tabIndex={-1}
                        />
                      )}
                    </span>
                  ),
                  's-spine-shot',
                  `${p.name}: ${p.link}`,
                )}
              </div>

              <div className="s-spine-txt">
                <div>
                  <h3>{p.name}</h3>
                  <p>{p.desc}</p>
                </div>
                <dl className="s-mono">
                  {p.client && (
                    <div>
                      <dt>For</dt>
                      <dd>{p.client}</dd>
                    </div>
                  )}
                  {p.kind && (
                    <div>
                      <dt>We made</dt>
                      <dd>{p.kind}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Open</dt>
                    <dd>
                      {go(
                        <>
                          {p.link} <span aria-hidden="true">&#8599;</span>
                        </>,
                        's-link',
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
