'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { OPEN_WORK, setShape, shapeOf } from '@/lib/shapes';
import { scrollTo } from '@/components/SmoothScroll';
import Phone from './Phone';
import AdaReel from './scenes/AdaReel';
import Film from './scenes/Film';
import HelthyGoal from './scenes/HelthyGoal';
import SemliToday from './scenes/SemliToday';
import TemegsDrawing from './scenes/TemegsDrawing';
import Arrow from './Arrow';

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
  /** Shown in its own world instead of the screenshot: see components/site/scenes. */
  scene?: 'film' | 'today' | 'reel' | 'goal' | 'drawing';
  /** A picture the spine is made of (file in /public/work), over its colour. */
  texture?: string;
  /** A light in the spine's ground, as a CSS image over its colour. */
  glow?: string;
  /** The project's mark, faint behind the open spine (file in /public/work). */
  mark?: string;
  markAt?: 'left' | 'right';
  /** The mark, faint, on the closed spine too. */
  markClosed?: boolean;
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

  // A name clicked in the hero list opens that project here, and the tray scrolls into view.
  useEffect(() => {
    const go = (e: Event) => {
      const i = items.findIndex((it) => it.name === (e as CustomEvent<string>).detail);
      if (i < 0) return;
      setOpen(i);
      const el = shelf.current?.closest('section') ?? shelf.current;
      if (el) scrollTo(el);
    };
    window.addEventListener(OPEN_WORK, go);
    return () => window.removeEventListener(OPEN_WORK, go);
  }, [items]);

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
    <div className="s-shelf" data-in="tray" ref={shelf} style={{ '--n': items.length } as React.CSSProperties}>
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
            data-texture={p.texture ? true : undefined}
            data-glow={p.glow ? true : undefined}
            style={
              {
                '--c': p.pigment,
                '--t': p.ink,
                ...(p.texture && { '--tex': `url(/work/${p.texture})` }),
                ...(p.glow && { '--glow': p.glow }),
              } as React.CSSProperties
            }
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

            {p.mark && p.markClosed && (
              <i
                className="s-spine-emblem"
                aria-hidden="true"
                style={{ '--mark': `url(/work/${p.mark})` } as React.CSSProperties}
              />
            )}

            <div className="s-spine-panel" id={`spine-${i}`}>
              {p.mark && (
                <i
                  className="s-spine-mark"
                  aria-hidden="true"
                  data-at={p.markAt}
                  style={{ '--mark': `url(/work/${p.mark})` } as React.CSSProperties}
                />
              )}
              <div className="s-spine-top s-mono">
                <span>
                  {no} / {String(items.length).padStart(2, '0')}
                </span>
                <span>{p.kind}</span>
              </div>

              <div className="s-spine-art" onMouseEnter={() => badge(true)} onMouseLeave={() => badge(false)}>
                {go(
                  p.scene === 'film' ? (
                    <Film on={on} />
                  ) : p.scene === 'reel' ? (
                    <AdaReel on={on} motion={motion} />
                  ) : p.scene === 'drawing' ? (
                    <TemegsDrawing on={on} motion={motion} />
                  ) : p.phones ? (
                    <span className="s-spine-phones">
                      {p.scene === 'goal' && <HelthyGoal on={on} motion={motion} />}
                      {p.phones.screens.map(({ src, poster }, k) => (
                        <Phone key={src}>
                          {p.scene === 'today' && k === 0 ? (
                            <SemliToday />
                          ) : (
                            <>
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
                            </>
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
                          {p.link} <Arrow />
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
