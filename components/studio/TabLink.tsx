'use client';

import Link, { useLinkStatus } from 'next/link';

/** The bar under a tab that runs while its page is on the way. Always rendered, so nothing shifts. */
function Bar() {
  const { pending } = useLinkStatus();
  return <span className="tab-bar" data-pending={pending || undefined} aria-hidden="true" />;
}

/** A lead tab: a plain link with a pending state, scroll kept where it is. */
export default function TabLink({ href, current, children }: { href: string; current: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} aria-current={current ? 'page' : undefined} scroll={false}>
      {children}
      {/* One mark, named for view transitions, so it slides to the new tab instead of jumping. */}
      {current && <span className="tab-mark" aria-hidden="true" />}
      <Bar />
    </Link>
  );
}
