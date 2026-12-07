const ARROWS = {
  ne: { c: '\u2197\uFE0E', x: 1, y: -1 },
  e: { c: '→', x: 1, y: 0 },
  s: { c: '↓', x: 0, y: 1 },
} as const;

/**
 * An arrow that leaves the way it points when its link is hovered, while a
 * fresh one arrives behind it from the other side (site.css, .s-arr). The
 * second arrow is the first one's text-shadow, so there is one glyph to
 * read and nothing doubled for screen readers or copying.
 */
export default function Arrow({ to = 'ne' }: { to?: keyof typeof ARROWS }) {
  const a = ARROWS[to];
  return (
    <em className="s-arr" aria-hidden="true" style={{ '--dx': a.x, '--dy': a.y } as React.CSSProperties}>
      <span>{a.c}</span>
    </em>
  );
}
