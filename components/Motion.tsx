'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(SplitText);

declare global {
  interface Window {
    __oceMotion?: boolean;
  }
}

/* How long each entrance runs, in seconds, for n parts; matches site.css. */
const LENGTH: Record<string, (n: number) => number> = {
  lines: (n) => 1.1 + (n - 1) * 0.08,
  rows: (n) => 0.75 + n * 0.07 + 0.8,
  stack: (n) => 1.3 + (n - 1) * 0.12 + 0.3,
  wipe: () => 1.4,
  fade: () => 0.9,
};

const splits = new WeakMap<HTMLElement, SplitText>();

/**
 * Splits a statement into lines, each in its own mask, numbered for the
 * stagger. A block of several paragraphs is split paragraph by paragraph,
 * with the count running on. Splits again if the width changes before it
 * plays (autoSplit), and is put back as it was once it has played.
 */
function split(el: HTMLElement) {
  const blocks = el.querySelectorAll<HTMLElement>(':scope > :is(h2, h3, p)');
  const s = SplitText.create(blocks.length ? [...blocks] : el, {
    type: 'lines',
    mask: 'lines',
    linesClass: 's-ln',
    autoSplit: true,
    onSplit(self) {
      self.lines.forEach((l, i) => (l as HTMLElement).style.setProperty('--i', String(i)));
      el.style.setProperty('--n', String(self.lines.length));
    },
  });
  splits.set(el, s);
}

/** Runs fn once the intro's ink has started to lift (straight away if there is none). */
function afterIntro(fn: () => void) {
  const d = document.documentElement;
  if (d.dataset.intro !== 'hold') return fn();
  const mo = new MutationObserver(() => {
    if (d.dataset.intro === 'hold') return;
    mo.disconnect();
    fn();
  });
  mo.observe(d, { attributes: true, attributeFilter: ['data-intro'] });
}

function play(el: HTMLElement) {
  el.dataset.inState = 'in';
  const kind = el.dataset.in ?? 'fade';
  const n = splits.get(el)?.lines.length ?? el.children.length;
  setTimeout(() => {
    splits.get(el)?.revert();
    splits.delete(el);
    el.dataset.inState = 'done';
  }, (LENGTH[kind] ?? LENGTH.fade)(Math.max(n, 1)) * 1000 + 120);
}

/**
 * The site's motion that isn't tied to one component:
 *
 * - Entrances. Anything marked data-in (see Reveal) waits in its starting
 *   pose, which CSS gives it from the first paint when <html data-motion> is
 *   set, and plays once as it comes into view. One observer for the page.
 * - Lean. Things marked data-lean lean a few pixels towards the pointer, and
 *   spring back when it leaves. Fine pointers only.
 */
export default function Motion() {
  const pathname = usePathname();

  // Entrances, looked for again on every page.
  useEffect(() => {
    const d = document.documentElement;
    window.__oceMotion = true;
    // The (Studio)-style label beside each section fades in without being marked.
    const els = [...document.querySelectorAll<HTMLElement>('[data-in]:not([data-in-state]), .s-say > .s-mono:not([data-in-state])')];
    if (!els.length) return;
    if (!d.hasAttribute('data-motion')) {
      for (const el of els) el.dataset.inState = 'done';
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          afterIntro(() => play(e.target as HTMLElement));
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );

    let gone = false;
    const ready = () => {
      if (gone) return;
      for (const el of els) {
        if (el.dataset.inState) continue;
        el.dataset.in ??= 'fade';
        if (el.dataset.in === 'lines') split(el);
        else {
          // A row of pictures counts only its pictures (Semli's phones stand on a coloured ground).
          const parts = el.dataset.in === 'stack' ? el.querySelectorAll(':scope > figure') : el.children;
          [...parts].forEach((c, i) => (c as HTMLElement).style.setProperty('--i', String(i)));
        }
        el.dataset.inState = 'wait';
        io.observe(el);
      }
    };
    // Lines are measured, so wait for the type to be in. The rest could go
    // now, but one start keeps everything on screen moving together.
    void document.fonts.ready.then(ready);

    return () => {
      gone = true;
      io.disconnect();
    };
  }, [pathname]);

  // Lean.
  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let el: HTMLElement | null = null;
    let tx = 0;
    let ty = 0;

    const release = () => {
      if (!el) return;
      el.style.translate = '';
      el.removeAttribute('data-leaning');
      el = null;
      tx = ty = 0;
    };

    const move = (e: PointerEvent) => {
      if (!fine.matches || e.pointerType !== 'mouse') return release();
      const t = (e.target as Element | null)?.closest<HTMLElement>('[data-lean]') ?? null;
      if (t !== el) {
        release();
        el = t;
        if (!el) return;
        el.setAttribute('data-leaning', '');
      }
      if (!el) return;
      // Measured where it stands at rest, not where the lean has put it.
      const r = el.getBoundingClientRect();
      const cx = r.left - tx + r.width / 2;
      const cy = r.top - ty + r.height / 2;
      const most = Number(el.dataset.lean) || 8;
      tx = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width / 2))) * most;
      ty = Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height / 2))) * most * 0.6;
      el.style.translate = `${tx.toFixed(2)}px ${ty.toFixed(2)}px`;
    };

    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', release);
    window.addEventListener('blur', release);
    return () => {
      release();
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', release);
      window.removeEventListener('blur', release);
    };
  }, []);

  // A page change mid-lean leaves nothing behind.
  useEffect(() => {
    for (const el of document.querySelectorAll<HTMLElement>('[data-leaning]')) {
      el.style.translate = '';
      el.removeAttribute('data-leaning');
    }
  }, [pathname]);

  return null;
}
