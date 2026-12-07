/**
 * Marks something to come in as it scrolls into view. Only the mark: the
 * motion is CSS (app/site.css, "Entrances") and one observer in Motion.tsx
 * sets it off, so pages stay server components.
 *
 * Every kind of thing has one entrance, the same everywhere:
 * - lines: statements and headings rise line by line out of a mask, like the
 *   display type at the top of each page.
 * - rows: hairline lists draw their rules in from the left, then each row's
 *   words rise.
 * - stack: a row of pictures; each is uncovered from the bottom while it
 *   settles from a slight zoom, then its caption fades up.
 * - wipe: one picture, uncovered the same way.
 * - fade: small things, a plain fade.
 */
export type RevealKind = 'lines' | 'rows' | 'stack' | 'wipe' | 'fade';

export default function Reveal({
  kind = 'lines',
  as: Tag = 'div',
  className,
  children,
}: {
  kind?: RevealKind;
  as?: 'div' | 'section' | 'ul' | 'dl' | 'p';
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Tag className={className} data-in={kind}>
      {children}
    </Tag>
  );
}
