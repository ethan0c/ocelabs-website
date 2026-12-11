'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

/*
 * Helthy, as its brand book opens: "Reach your goal faster." on the calm lime
 * with its contour lines, and the goal medal standing beside it. Their rules
 * (helthy_app docs/brand.md): DM Sans 500, tracking 0, the medals carry the
 * page, lit from the top left.
 *
 * Opening the spine strikes the medal the way their site brings one in: it
 * resolves from 16 px cells to 8 px cells to sharp, in stepped frames, never
 * tweened. Cells keep hard edges (alpha is either in or out). Without motion
 * it is simply there.
 */

const SRC = '/work/helthy/medal-goal.webp';
/** Cell sizes in CSS px, then sharp. Each frame holds this long. */
const CELLS = [16, 8] as const;
const FRAME = 160;
/** Waits for the panel to fade in before the first frame. */
const DELAY = 420;

export default function HelthyGoal({ on, motion }: { on: boolean; motion: boolean }) {
  const img = useRef<HTMLImageElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  // 'rest': not yet struck (hidden); a number: drawn in cells of that size; 'sharp': the render itself.
  // Without motion it is always sharp; closed, it waits to be struck again.
  const [stage, setStage] = useState<'rest' | number | 'sharp'>('rest');
  const state = !motion ? 'sharp' : on ? stage : 'rest';

  useEffect(() => {
    if (!motion || !on) return;
    const timers: number[] = [];
    const draw = (cell: number) => {
      const im = img.current;
      const c = cv.current;
      if (!im || !c || !im.complete || !im.naturalWidth) return false;
      const cols = Math.max(1, Math.round(im.clientWidth / cell));
      const rows = Math.max(1, Math.round(im.clientHeight / cell));
      c.width = cols;
      c.height = rows;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return false;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(im, 0, 0, cols, rows);
      const px = ctx.getImageData(0, 0, cols, rows);
      for (let i = 3; i < px.data.length; i += 4) px.data[i] = px.data[i] >= 128 ? 255 : 0;
      ctx.putImageData(px, 0, 0);
      return true;
    };
    CELLS.forEach((cell, k) => {
      timers.push(window.setTimeout(() => setStage(draw(cell) ? cell : 'sharp'), DELAY + k * FRAME));
    });
    timers.push(window.setTimeout(() => setStage('sharp'), DELAY + CELLS.length * FRAME));
    return () => {
      timers.forEach(clearTimeout);
      setStage('rest');
    };
  }, [on, motion]);

  return (
    <span className="sc-goal" aria-hidden="true">
      <span className="sc-goal-words">Reach your goal faster.</span>
      <span className="sc-goal-medal" data-state={typeof state === 'number' ? 'cells' : state}>
        <Image ref={img} src={SRC} alt="" width={640} height={635} sizes="(max-width: 800px) 30vw, 14vw" />
        <canvas ref={cv} />
      </span>
    </span>
  );
}
