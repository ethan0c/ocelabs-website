'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Shared so anything else that needs to scroll (anchors, nav) goes through Lenis. */
let lenis: Lenis | null = null;

/**
 * A trackpad already scrolls with its own momentum, on the browser's scroll
 * thread, which is smoother than anything we can do in JavaScript. So Lenis
 * only smooths mouse wheels and leaves trackpads native.
 *
 * There is no API that names the device, so this reads the event. A trackpad
 * gives (in Chrome and Safari) a legacy wheelDeltaY of exactly -3 × deltaY,
 * or sideways drift. A mouse wheel gives whole notches: wheelDeltaY in steps
 * of 120, or deltaMode in lines. When unsure, it guesses trackpad: native
 * scrolling is the safe way to be wrong.
 */
/**
 * Whether trackpads get the glide too. Off while the frames are being
 * checked: once a trackpad scroll in Safari never stutters, turning this on
 * gives trackpads the same weighted glide as a mouse wheel.
 */
const SMOOTH_TRACKPADS = false;

function looksLikeTrackpad(e: WheelEvent) {
  if (e.deltaMode !== 0) return false;
  const legacy = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
  if (legacy) {
    if (legacy === -3 * e.deltaY) return true;
    // Safari reports a mouse notch as ~4.0002px, so the notch count in
    // wheelDeltaY is the reliable sign of a wheel, not a whole deltaY.
    if (legacy % 120 === 0) return e.deltaX !== 0;
  }
  return true;
}

export function scrollTo(target: string | number | HTMLElement) {
  if (lenis) lenis.scrollTo(target, { offset: 0 });
  else if (typeof target !== 'number' && typeof target !== 'string') {
    target.scrollIntoView({ behavior: 'smooth' });
  }
}

/**
 * Owns the site's only requestAnimationFrame loop.
 *
 * Lenis and GSAP each ship their own rAF driver, and running both means two
 * loops fighting over the same frame — the classic source of scroll jank. So
 * Lenis is stepped from GSAP's ticker instead, and lag smoothing is off so a
 * dropped frame doesn't get "caught up" with a visible jump.
 */
export default function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    // Respect the OS setting — no hijacked scroll for people who asked for less motion.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const instance = new Lenis({
      // Follows the wheel: each frame closes a share of the gap to where the
      // wheel has sent it. A fixed-length tween per wheel event instead
      // restarts on every one of a trackpad's many events and trails behind
      // the fingers, which reads as lag.
      lerp: 0.12,
      touchMultiplier: 1.6,
      // Native momentum on touch already feels right; only smooth wheel input.
      syncTouch: false,
      // Decided once per gesture (wheel events less than 200ms apart), so a
      // trackpad swipe never switches between native and smoothed halfway,
      // and any trackpad-looking event makes the whole gesture native. With
      // smoothWheel off for an event, Lenis stops its own glide and lets the
      // browser scroll, and still follows along for ScrollTrigger.
      virtualScroll: ({ event }) => {
        if (event instanceof WheelEvent) {
          const now = event.timeStamp;
          if (now - last > 200) native = false;
          last = now;
          if (!native && !SMOOTH_TRACKPADS && looksLikeTrackpad(event)) native = true;
          instance.options.smoothWheel = !native;
        }
        return true;
      },
    });
    let last = -Infinity;
    let native = false;
    lenis = instance;

    instance.on('scroll', ScrollTrigger.update);

    const step = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(step);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(step);
      instance.destroy();
      lenis = null;
    };
  }, []);

  // A client-side nav keeps the old scroll offset otherwise, and any ScrollTrigger
  // measured against the previous page's height is now wrong. A link with a hash
  // (/starter#start) lands on that section instead, clear of the sticky nav.
  useEffect(() => {
    ScrollTrigger.refresh();
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    // Both paths honour the target's scroll-margin-top.
    if (target) {
      if (lenis) lenis.scrollTo(target, { immediate: true });
      else target.scrollIntoView();
    } else {
      lenis?.scrollTo(0, { immediate: true });
    }
  }, [pathname]);

  return null;
}
