import { ViewTransition } from 'react';

/*
 * Motion for studio pages, on the browser's View Transitions:
 * - going deeper (Today → a lead) slides left; coming back slides right;
 * - a page that arrives after its skeleton rises in;
 * - anything else (refreshes, browser back) just swaps.
 * Links opt in with transitionTypes={FORWARD} or {BACK}.
 */

export const FORWARD = ['nav-forward'];
export const BACK = ['nav-back'];

const DIRECTIONAL = { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' };

/** Wraps a page's content. Put it in each page, not a layout: layouts persist, so they never enter or exit. */
export function Page({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={{ ...DIRECTIONAL, default: 'reveal' }} exit={DIRECTIONAL} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

/** Wraps a loading skeleton: slides in with the navigation, then steps aside quickly for the content. */
export function Skeleton({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={DIRECTIONAL} exit="sk-out" default="none">
      <div aria-busy="true" aria-live="polite">
        <span className="sr-only">Loading</span>
        {children}
      </div>
    </ViewTransition>
  );
}

/** Content that swaps in place (a tab): crossfades, no direction. */
export function Swap({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <ViewTransition key={id} name="swap" share="auto" enter="auto" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

/** A grey block standing in for text or a figure. Square, like everything else. */
export function Bone({ w = '100%', h = '0.9rem', className }: { w?: string; h?: string; className?: string }) {
  return <span className={`bone${className ? ` ${className}` : ''}`} style={{ width: w, height: h }} aria-hidden="true" />;
}
