import { MARK_PATH } from '@/lib/logo';

/** The mark's three bands, top to bottom, as separate shapes so each can draw in on its own. */
const BANDS = MARK_PATH.split(/(?=M)/);

/**
 * The mark, drawn band by band (see .s-mark-bands in site.css). Used by the
 * intro loader and by the page turn home, so the two read as one moment.
 */
export default function MarkBands({ className = '' }: { className?: string }) {
  return (
    <svg className={`s-mark-bands ${className}`} viewBox="0 0 40 40" aria-hidden="true">
      {BANDS.map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
    </svg>
  );
}
