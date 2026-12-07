'use client';

import Image from 'next/image';
import type { CSSProperties } from 'react';
import { useSeen } from './useSeen';

/*
 * Temegs Engineering, drawn before it is built. Their home page comes up as a
 * technical drawing in fine white line on blueprint navy, a stroke at a time:
 * the bar, the headline, the buttons, the service tabs, the four figures.
 * Then the real site fills the drawing, and the last thing to land is the red
 * deck on their mark in the title block, which carries the founder's name
 * where a drawing carries its chief engineer's approval.
 *
 * The lines are traced from the screenshot (public/work/temegs.png, here in
 * 800 x 500), so the site lands exactly on its own drawing. At rest it is
 * built; opening the spine draws it again.
 */

/** Drawn in this order. */
const LINES = [
  'M0 40H800', // the bar
  'M0 360H800M0 392H800', // the service tabs
  'M252 360V392M400 360V392M548 360V392',
  'M104 12H122V15H104ZM104 19H122M128 20H257', // the logo
  'M347 20H366M382 20H402M418 20H447M463 20H491M506 20H533', // the menu
  'M623 9H696V31H623Z', // Request a quote
  'M104 120H372M104 156H401M104 192H442', // the headline
  'M104 224H390M104 238H383M104 252H186',
  'M104 279H198V303H104ZM205 279H283V303H205Z', // the two buttons
  'M116 377H191M264 377H335M412 377H449M560 377H609',
  'M104 432H240M256 432H392M408 432H544M560 432H696', // the four figures
  'M104 458H150M256 458H318M408 458H424M560 458H672',
  'M104 485H164M256 485H324M408 485H476M560 485H645',
];

export default function TemegsDrawing({ on, motion }: { on: boolean; motion: boolean }) {
  const [ref, seen] = useSeen<HTMLSpanElement>();
  const go = on && seen;
  return (
    <span className="sc-dwg" ref={ref} data-state={go ? 'go' : 'rest'} aria-hidden="true">
      <span className="sc-dwg-sheet">
        <span className="sc-dwg-built">
          <Image src="/work/temegs.png" alt="" width={1600} height={1000} sizes="(max-width: 800px) 100vw, 60vw" />
          {go && motion && (
            <video src="/work/temegs.mp4" muted loop playsInline autoPlay preload="metadata" tabIndex={-1} />
          )}
        </span>
        <svg className="sc-dwg-lines" viewBox="0 0 800 500" preserveAspectRatio="none">
          <path d="M0 0H800V500H0Z" pathLength={1} />
          {LINES.map((d, i) => (
            <path key={i} d={d} pathLength={1} style={{ '--k': i } as CSSProperties} />
          ))}
        </svg>
      </span>

      <span className="sc-dwg-dim s-mono">
        <i />
        <span>1440</span>
      </span>

      <span className="sc-dwg-foot s-mono">
        <span>Home page · Elevation · Scale 1:1</span>
        <span className="sc-dwg-block">
          <svg viewBox="0 0 42 38">
            <path className="sc-dwg-deck" fill="#E5383B" d="M0 0h42v4.5H0z" />
            <path fill="currentColor" d="M0 8h42v6Q26.5 14 26.5 27v11h-11V27Q15.5 14 0 14z" />
          </svg>
          <span>
            <b>Temegs Engineering Ltd</b>
            <span>Port Harcourt · Est. 1989 · Drg. 001</span>
            <span>Approved: Engr. U. M. Onyejesi</span>
          </span>
        </span>
      </span>
    </span>
  );
}
