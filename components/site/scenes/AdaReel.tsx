'use client';

import Image from 'next/image';
import { useSeen } from './useSeen';

/*
 * Ada Palm, the way their site opens (src/components/Loader.tsx in their
 * repo), in a screening room: on black the white palm mark comes up and pulls
 * sharp, dissolves into the signature on the same spot, and the signature
 * travels up into the corner where their bar keeps it while the showreel
 * comes up underneath. Same timings, in CSS (site.css, .sc-reel).
 *
 * At rest everything is in its final place, so a closing spine never snaps
 * back; opening plays it from the black again. The reel itself only runs on
 * fine pointers, like every clip on the tray; elsewhere its first frame shows.
 */
export default function AdaReel({ on, motion }: { on: boolean; motion: boolean }) {
  const [ref, seen] = useSeen<HTMLSpanElement>();
  const go = on && seen;
  return (
    <span className="sc-reel" ref={ref} data-state={go ? 'go' : 'rest'} aria-hidden="true">
      <Image src="/work/adapalm/reel.jpg" alt="" width={960} height={540} sizes="(max-width: 800px) 100vw, 60vw" />
      {go && motion && <video src="/work/adapalm/reel.mp4" muted loop playsInline autoPlay preload="auto" tabIndex={-1} />}
      <i className="sc-reel-field" />
      <i className="sc-reel-palm" />
      <i className="sc-reel-sig" />
    </span>
  );
}
