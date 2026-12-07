import { MARK_PATH } from '@/lib/logo';

/** The mark's three bands, top to bottom, as separate shapes so each can draw in on its own. */
const BANDS = MARK_PATH.split(/(?=M)/);

/**
 * The mark, drawn band by band (see .s-mark-bands in site.css). Used by the
 * intro loader and by the page turn home, so the two read as one moment.
 *
 * Each band is its own svg in its own window: the window slides in from the
 * left while the band slides the other way inside it, so the band stays put
 * and is wiped on. Both are plain moves of HTML boxes, which the GPU does
 * alone, so the drawing stays smooth and sharp while the page underneath is
 * still busy loading.
 */
export default function MarkBands({ className = '' }: { className?: string }) {
  return (
    <span className={`s-mark-bands ${className}`} aria-hidden="true">
      {BANDS.map((d) => (
        <span key={d} className="s-band">
          <svg viewBox="0 0 40 40">
            <path d={d} fill="currentColor" />
          </svg>
        </span>
      ))}
    </span>
  );
}
