'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

/*
 * Top-right studio button, for the two of us only. Signed in: the account's
 * initial, going to the studio. Signed out: nothing, so a visitor is never
 * left wondering whether the site wants them to have an account; the sign-in
 * is a quiet icon in the footer bar. The check is a fetch after mount so the
 * public pages stay static.
 */
export default function ProfileButton() {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((me: { email: string } | null) => {
        if (live && me?.email) setEmail(me.email);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (email) {
    return (
      <Link href="/studio" className="profile-btn" data-in aria-label={`Studio, signed in as ${email}`} title={email}>
        <span aria-hidden="true">{email[0].toUpperCase()}</span>
      </Link>
    );
  }

  return null;
}
