'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { setShape, shapeOf } from '@/lib/shapes';
import Phone, { Fluid } from './Phone';

type Props = {
  index: number;
  name: string;
  kind?: string;
  /** Shown under the name on the Work page; left off on the home page. */
  desc?: string;
  /** Where the card goes: a page of ours, or the live site. */
  href: string;
  external: boolean;
  /** Files in /public/work. */
  shot: string;
  clip?: string;
  sizes: string;
  priority?: boolean;
  /** An app: its screens in phones over a moving ground of its own colours
   *  (base first), in place of the site shot. A screen is a still, or a
   *  recording with a poster. */
  phones?: { colors: string[]; screens: { src: string; poster?: string }[] };
  /** A site: its recording shown whole, as a window on a ground of these
   *  tones (base first), in place of filling the frame and being cropped. */
  ground?: string[];
};

/**
 * One project. The frame wipes open as it enters, the footage plays while it
 * is on screen and drifts a little against the scroll, and pointing at it
 * turns the shape into that project.
 *
 * Clips play on fine pointers only: on a phone, playing one per card would
 * download each of them over cellular just for scrolling past.
 */
export default function WorkCard({ index, name, kind, desc, href, external, shot, clip, sizes, priority, phones, ground }: Props) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [seen, setSeen] = useState(false);
  const [motion, setMotion] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const canPlay =
      Boolean(clip || phones) &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          setMotion(canPlay);
        }
        for (const v of el.querySelectorAll('video')) {
          if (entry.isIntersecting && !document.hidden) void v.play().catch(() => {});
          else v.pause();
        }
      },
      { threshold: 0.18 },
    );
    io.observe(el);

    // The footage drifts against the scroll, a few percent either way.
    const media = el.querySelector<HTMLElement>('.s-media');
    let queued = false;
    const drift = () => {
      queued = false;
      if (!media) return;
      const r = media.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      media.style.setProperty('--py', `${(((r.top + r.height / 2 - vh / 2) / vh) * -5).toFixed(2)}%`);
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(drift);
    };
    drift();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [clip, phones]);

  // Videos mount after the observer's first report, so start them here too.
  useEffect(() => {
    if (!motion || !seen) return;
    for (const v of ref.current?.querySelectorAll('video') ?? []) void v.play().catch(() => {});
  }, [motion, seen]);

  // A site's window leans a few degrees toward the pointer while it is over the card.
  const lean = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = ref.current?.querySelector<HTMLElement>('.s-screen');
    if (!el) return;
    const r = e.currentTarget.getBoundingClientRect();
    el.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 7).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${(((e.clientY - r.top) / r.height - 0.5) * -5).toFixed(2)}deg`);
  };
  const level = () => {
    const el = ref.current?.querySelector<HTMLElement>('.s-screen');
    el?.style.setProperty('--ry', '0deg');
    el?.style.setProperty('--rx', '0deg');
  };

  const point = (on: boolean) => {
    document.documentElement.style.setProperty('--cs', on ? '1' : '0');
    if (on) setShape(shapeOf(name), true);
  };
  // Leaving the page by the card would otherwise strand the badge at full size.
  useEffect(() => () => void document.documentElement.style.setProperty('--cs', '0'), []);

  const body = (
    <>
      {phones ? (
        <div className="s-media s-media--phones" style={{ background: phones.colors[0] }}>
          <div className="s-stage">
            <Fluid colors={phones.colors} />
            {phones.screens.map(({ src, poster }) => (
              <Phone key={src}>
                <Image src={`/work/${poster ?? src}`} alt={`${name} app screen`} width={660} height={1434} sizes="(max-width: 800px) 30vw, 18vw" />
                {poster && motion && seen && (
                  <video src={`/work/${src}`} muted loop playsInline preload="metadata" aria-hidden="true" tabIndex={-1} />
                )}
              </Phone>
            ))}
          </div>
        </div>
      ) : ground ? (
        <div className="s-media s-media--screen" style={{ background: ground[0] }}>
          <div className="s-stage">
            <Fluid colors={ground} />
            <div className="s-screen">
              <Image src={`/work/${shot}`} alt={`${name} screenshot`} width={1600} height={1000} sizes={sizes} preload={priority} />
              {clip && motion && seen && (
                <video src={`/work/${clip}`} muted loop playsInline preload="metadata" aria-hidden="true" tabIndex={-1} />
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="s-media">
          <Image src={`/work/${shot}`} alt={`${name} screenshot`} width={1600} height={1000} sizes={sizes} preload={priority} />
          {clip && motion && seen && (
            <video src={`/work/${clip}`} muted loop playsInline preload="metadata" aria-hidden="true" tabIndex={-1} />
          )}
        </div>
      )}
      <div className="s-cap">
        <b>
          <span className="s-mono s-mute">{String(index + 1).padStart(2, '0')}</span>
          {name}
        </b>
        {kind && <span className="s-mono s-mute">{kind}</span>}
      </div>
      {desc && <p className="s-card-desc">{desc}</p>}
    </>
  );

  const shared = {
    ref,
    className: 's-card',
    'data-seen': seen,
    onMouseEnter: () => point(true),
    onMouseLeave: () => {
      point(false);
      level();
    },
    onMouseMove: ground ? lean : undefined,
    onFocus: () => setShape(shapeOf(name), true),
  };

  return external ? (
    <a {...shared} href={href} target="_blank" rel="noopener noreferrer">
      {body}
    </a>
  ) : (
    <Link {...shared} href={href}>
      {body}
    </Link>
  );
}
