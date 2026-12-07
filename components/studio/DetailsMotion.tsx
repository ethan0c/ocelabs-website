'use client';

import { useEffect } from 'react';

/*
 * Every <details> in the studio opens and closes with motion instead of
 * snapping: the box eases to its new height while what's inside fades.
 * A details whose panel floats (the header's More menu) drops its panel in
 * and out instead, and closes on Escape or a click elsewhere. Clicking again
 * mid-way reverses from where it is. With reduced motion, the browser's
 * own instant toggle is left alone.
 *
 * One listener for the whole studio, so server-rendered disclosures need
 * nothing of their own. data-motion="off" on a details (or around it) opts out.
 */

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

export default function DetailsMotion() {
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    // Where each details is heading while it animates: true open, false closed.
    const heading = new WeakMap<HTMLDetailsElement, boolean>();
    const running = new WeakMap<HTMLDetailsElement, Animation[]>();

    const summaryOf = (d: HTMLDetailsElement) => d.querySelector<HTMLElement>(':scope > summary');
    const body = (d: HTMLDetailsElement) => [...d.children].filter((c): c is HTMLElement => c.tagName !== 'SUMMARY' && c instanceof HTMLElement);
    const floating = (d: HTMLDetailsElement) => body(d).find((c) => getComputedStyle(c).position === 'absolute');

    const stop = (d: HTMLDetailsElement) => {
      running.get(d)?.forEach((a) => a.cancel());
      running.delete(d);
    };

    const finish = (d: HTMLDetailsElement, open: boolean) => {
      d.style.removeProperty('overflow');
      d.style.removeProperty('height');
      if (!open) d.open = false;
      heading.delete(d);
      running.delete(d);
    };

    const toggle = (d: HTMLDetailsElement, open: boolean) => {
      const panel = floating(d);
      if (panel) {
        stop(d);
        heading.set(d, open);
        d.open = true;
        const a = panel.animate(
          [
            { opacity: 0, transform: 'translateY(-6px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: open ? 200 : 140, easing: open ? EASE : 'ease-in', direction: open ? 'normal' : 'reverse', fill: 'both' },
        );
        running.set(d, [a]);
        a.onfinish = () => {
          a.cancel();
          finish(d, open);
        };
        return;
      }

      // Measured as it looks right now, so a reversal starts from mid-way.
      const from = d.getBoundingClientRect().height;
      stop(d);
      const startOpacity = open ? 0 : 1;
      d.open = open;
      const to = d.getBoundingClientRect().height;
      d.open = true;
      heading.set(d, open);
      d.style.overflow = 'hidden';

      const distance = Math.abs(to - from);
      const duration = Math.round(Math.min(open ? 420 : 300, (open ? 200 : 160) + distance * 0.35));
      const easing = open ? EASE : 'cubic-bezier(0.4, 0, 0.2, 1)';
      const size = d.animate({ height: [`${from}px`, `${to}px`] }, { duration, easing });
      const fades = body(d).map((c) =>
        c.animate({ opacity: [startOpacity, 1 - startOpacity] }, { duration: open ? duration : Math.round(duration * 0.6), easing: 'ease', fill: 'both' }),
      );
      running.set(d, [size, ...fades]);
      size.onfinish = () => {
        fades.forEach((f) => f.cancel());
        finish(d, open);
      };
    };

    const isOpen = (d: HTMLDetailsElement) => heading.get(d) ?? d.open;

    const managed = (d: Element | null): d is HTMLDetailsElement =>
      d instanceof HTMLDetailsElement && Boolean(d.closest('.studio')) && !d.closest('[data-motion="off"]');

    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      // A click outside an open floating menu closes it.
      document.querySelectorAll<HTMLDetailsElement>('.studio details[open]').forEach((d) => {
        if (isOpen(d) && floating(d) && !d.contains(target)) reduce.matches ? (d.open = false) : toggle(d, false);
      });

      if (e.defaultPrevented || reduce.matches || e.button !== 0) return;
      const summary = target?.closest?.('summary');
      const d = summary?.parentElement ?? null;
      if (!managed(d) || summaryOf(d) !== summary) return;
      e.preventDefault();
      toggle(d, !isOpen(d));
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      document.querySelectorAll<HTMLDetailsElement>('.studio details[open]').forEach((d) => {
        if (!isOpen(d) || !floating(d)) return;
        if (reduce.matches) d.open = false;
        else toggle(d, false);
        summaryOf(d)?.focus();
      });
    };

    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return null;
}
