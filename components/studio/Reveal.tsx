'use client';

import { useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

/*
 * Things that come and go in the studio open and close instead of popping:
 * the height eases from nothing to its natural size (a 0fr → 1fr grid row,
 * so nothing is measured) while the content fades in. On the way out the
 * last content is kept on screen until it has folded away, so a block whose
 * data is already gone (a discarded draft, a skipped email) still closes
 * smoothly. Reduced motion makes it near-instant.
 */

type Tag = 'div' | 'li';

type Props = {
  show: boolean;
  children?: ReactNode;
  /** Animate in when first mounted already showing (something just added). Default: appear still. */
  appear?: boolean;
  /** For a row in a list: the wrapper becomes the <li>. */
  as?: Tag;
  /** Inline bits (a button beside others): fade only, no height. */
  inline?: boolean;
  className?: string;
  onExited?: () => void;
};

export default function Reveal({ show, children, appear = false, as = 'div', inline = false, className, onExited }: Props) {
  const [present, setPresent] = useState(show);
  const [was, setWas] = useState(show);
  // Whether the next entrance animates: not for what was there on arrival, yes for anything after.
  const [animate, setAnimate] = useState(appear);
  // Settled open: lets focus rings and shadows spill out again.
  const [settled, setSettled] = useState(!(show && appear));
  const [kept, setKept] = useState<ReactNode>(show ? children : null);

  if (show !== was) {
    setWas(show);
    setSettled(false);
    // Anything that comes in after the first render is news, so it animates.
    setAnimate(true);
    if (show) setPresent(true);
  }
  if (show && kept !== children) setKept(children);
  if (!present) return null;

  const Wrap = as;
  return (
    <Wrap
      className={`reveal${inline ? ' reveal--inline' : ''}${className ? ` ${className}` : ''}`}
      data-open={show || undefined}
      data-appear={animate || undefined}
      data-settled={(show && settled) || undefined}
      inert={!show || undefined}
      onTransitionEnd={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.propertyName !== (inline ? 'opacity' : 'grid-template-rows')) return;
        if (show) {
          setSettled(true);
          return;
        }
        setPresent(false);
        setKept(null);
        onExited?.();
      }}
    >
      <div className="reveal-in">{show ? children : kept}</div>
    </Wrap>
  );
}

export type RevealItem = { key: string; node: ReactNode };

type Row = RevealItem & { live: boolean; fresh: boolean };

/**
 * A list whose rows open in when they arrive and fold away when they leave,
 * even when the list comes from the server: a row that drops out of `items`
 * stays where it was, closing, then goes.
 */
export function RevealList({ items, as = 'ul', className, label }: { items: RevealItem[]; as?: 'ul' | 'ol'; className?: string; label?: string }) {
  const [rows, setRows] = useState<Row[]>(() => items.map((i) => ({ ...i, live: true, fresh: false })));
  const [last, setLast] = useState(items);

  if (items !== last) {
    setLast(items);
    setRows(merge(rows, items));
  }

  const List = as;
  return (
    <List className={className} aria-label={label}>
      {rows.map((r) => (
        <Reveal key={r.key} as="li" show={r.live} appear={r.fresh} onExited={() => setRows((rs) => rs.filter((x) => x.key !== r.key || x.live))}>
          {r.node}
        </Reveal>
      ))}
    </List>
  );
}

/** The new list in its order, with rows that just left kept after the row they used to follow. */
function merge(prev: Row[], items: RevealItem[]): Row[] {
  const had = new Set(prev.filter((r) => r.live).map((r) => r.key));
  const keys = new Set(items.map((i) => i.key));
  const out: Row[] = items.map((i) => ({ ...i, live: true, fresh: !had.has(i.key) }));
  prev.forEach((r, n) => {
    if (keys.has(r.key)) return;
    const gone = { ...r, live: false, fresh: false };
    // After the nearest earlier row that's still on screen; otherwise first.
    let at = 0;
    for (let k = n - 1; k >= 0; k--) {
      const i = out.findIndex((o) => o.key === prev[k].key);
      if (i >= 0) {
        at = i + 1;
        break;
      }
    }
    out.splice(at, 0, gone);
  });
  return out;
}

/**
 * For a row that goes away by index (a hand-written quote line): fold it
 * shut first, then remove it, so the rows under it slide up instead of
 * jumping. The removal is flushed before the fold is undone, so the reused
 * element never flashes back open.
 */
export function collapseThen(el: HTMLElement | null, done: () => void) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
  el.style.overflow = 'hidden';
  const a = el.animate(
    [
      { height: `${el.offsetHeight}px`, opacity: 1 },
      { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px', borderBottomWidth: '0px' },
    ],
    { duration: 240, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
  );
  a.onfinish = () => {
    flushSync(done);
    a.cancel();
    el.style.removeProperty('overflow');
  };
}
