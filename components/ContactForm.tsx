'use client';

import { FormEvent, useState } from 'react';

/* Our own route: creates the lead in the studio and replies from hello@. */
const ENDPOINT = '/api/inquiry';

/* Ranges start at the floor stated on the page. "Not sure" stays first so an
   undecided visitor isn't pushed into a number before the first conversation. */
const BUDGETS = ['Not sure yet', '$5k–10k', '$10k–20k', '$20k–40k', '$40k+'];

type Note = { kind: 'error' | 'ok'; text: string } | null;

export default function ContactForm({ budgets = BUDGETS }: { budgets?: string[] }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [budget, setBudget] = useState(budgets[0]);
  const [hp, setHp] = useState('');
  const [sending, setSending] = useState(false);
  // The form steps out (leaving) before the thank-you steps in (sent).
  const [leaving, setLeaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [note, setNote] = useState<Note>(null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setNote(null);

    if (!name.trim()) {
      setNote({ kind: 'error', text: 'Please add your name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNote({ kind: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (!message.trim()) {
      setNote({ kind: 'error', text: 'Please add a message.' });
      return;
    }

    setSending(true);
    // Sending shows for at least a beat, so a fast reply doesn't flicker past it.
    const beat = new Promise((r) => setTimeout(r, 900));
    try {
      const body = new FormData();
      body.append('name', name);
      body.append('email', email);
      body.append('message', message);
      body.append('budget', budget);
      body.append('website', hp);

      const res = await fetch(ENDPOINT, {
        method: 'POST',
        body,
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        await beat;
        setLeaving(true);
        window.setTimeout(() => setSent(true), 520);
        return;
      }

      const data = (await res.json()) as { error?: string; errors?: Array<{ message?: string }> };
      setNote({
        kind: 'error',
        text: data.error ?? data.errors?.[0]?.message ?? 'Something went wrong. Try emailing us directly.',
      });
    } catch {
      setNote({ kind: 'error', text: 'Something went wrong. Try emailing us directly.' });
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    const first = name.trim().split(/\s+/)[0];
    const rows: [string, string][] = [
      ['To', 'hello@ocelabs.xyz'],
      ['Reply to', email],
      ...(budget ? [['Budget', budget] as [string, string]] : []),
    ];
    return (
      <div className="s-sent" role="status">
        <p className="s-sent-k s-mono">
          <i aria-hidden="true" /> Sent
        </p>
        <h3 className="s-sent-title">
          <span className="l">
            <span>Thanks, {first}.</span>
          </span>{' '}
          <span className="l">
            <span>It&apos;s with us.</span>
          </span>
        </h3>
        <dl className="s-sent-rows">
          {rows.map(([k, v], i) => (
            <div key={k} style={{ '--i': i } as React.CSSProperties}>
              <dt className="s-mono">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="s-sent-note">
          One of us will reply within a day, from hello@ocelabs.xyz. If it hasn&apos;t arrived by tomorrow, have a
          look in spam.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={sending} data-leaving={leaving || undefined}>
      {/* Honeypot. Hidden from people; bots fill every field. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="message">Message</label>
        <textarea
          id="message"
          name="message"
          rows={5}
          placeholder="Tell us a little about your project"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      {/* The ranges side by side, one tap each, rather than hidden in a
          dropdown: seeing them together frames the price. Native radios, so
          arrow keys, screen readers and phones work as for any choice. */}
      <div className="field field--pick" role="radiogroup" aria-labelledby="budget-k">
        <span className="field-k" id="budget-k">
          Budget
        </span>
        <span className="pick">
          {budgets.map((b) => (
            <label key={b} className="pick-opt">
              <input type="radio" name="budget" value={b} checked={budget === b} onChange={() => setBudget(b)} />
              <span>{b}</span>
            </label>
          ))}
        </span>
      </div>

      <button type="submit" className="block block--primary s-send" data-sending={sending} disabled={sending} data-lean="6">
        {/* The word turns over to Sending; the arrow keeps leaving, and a line runs along the foot. */}
        <span className="s-send-t">
          <span aria-hidden={sending}>Send</span>
          <span aria-hidden={!sending}>Sending</span>
        </span>
        <span className="arrow" aria-hidden="true">
          &rarr;
        </span>
        <i className="s-send-bar" aria-hidden="true" />
      </button>

      <p className="form-note" data-kind={note?.kind} role="status" aria-live="polite">
        {note?.text}
      </p>

      <p className="contact-direct">
        Or email <a href="mailto:hello@ocelabs.xyz">hello@ocelabs.xyz</a>
      </p>
    </form>
  );
}
