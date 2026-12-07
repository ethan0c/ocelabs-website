'use client';

import { FormEvent, useRef, useState } from 'react';
import Reveal from '@/components/studio/Reveal';

/* Our own route: creates the lead in the studio and replies from hello@. */
const ENDPOINT = '/api/inquiry';

/* Ranges start at the floor stated on the page. "Not sure" stays first so an
   undecided visitor isn't pushed into a number before the first conversation. */
const BUDGETS = ['Not sure yet', '$5k–10k', '$10k–20k', '$20k–40k', '$40k+'];

/* `n` changes with every new note, so the same words said twice still arrive as news. */
type Note = { kind: 'error' | 'ok'; text: string; n: number; fallback?: boolean } | null;
type Field = 'name' | 'email' | 'message';
const FIELDS: Field[] = ['name', 'email', 'message'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COUNT = ['', 'One thing', 'Two things', 'Three things'];

/** What's wrong with each field right now, in words that say how to fix it. */
function problems(v: Record<Field, string>): Partial<Record<Field, string>> {
  const out: Partial<Record<Field, string>> = {};
  if (!v.name.trim()) out.name = 'Add your name, so we know who we’re writing back to.';
  if (!v.email.trim()) out.email = 'Add your email. It’s the only way we can reply.';
  else if (!EMAIL.test(v.email.trim())) out.email = 'That email looks unfinished. Check for a missing @ or ending, like .com.';
  if (!v.message.trim()) out.message = 'Tell us a line or two about what you want to make.';
  return out;
}

/** A mail link that carries what they wrote, so a failed send costs them nothing. */
function mailto(name: string, message: string) {
  const body = `${message.trim().slice(0, 1500)}\n\n${name.trim()}`;
  return `mailto:hello@ocelabs.xyz?subject=${encodeURIComponent('New project')}&body=${encodeURIComponent(body)}`;
}

/** Where this visitor came from: the page with the form, the page they first opened (with its utm_ tags) and the site that linked them here. */
function whereFrom() {
  const first = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const landing = new URL(first?.name || location.href);
  let referrer = '';
  try {
    const r = new URL(document.referrer);
    if (r.host !== location.host) referrer = r.host.replace(/^www\./, '');
  } catch {
    /* no referrer */
  }
  const utm = [...landing.searchParams].filter(([k]) => k.startsWith('utm_'));
  return { page: location.pathname, landing: landing.pathname, referrer, utm: new URLSearchParams(utm).toString() };
}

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
  // Fields that have been called out. Each keeps its message, worded for what's
  // wrong right now, until the field is fixed; then the message folds away by itself.
  const [called, setCalled] = useState<Partial<Record<Field, true>>>({});
  const [tried, setTried] = useState(false);
  const [book, setBook] = useState('');
  const send = useRef<HTMLButtonElement>(null);

  const live = problems({ name, email, message });
  const error = (f: Field) => (called[f] ? live[f] : undefined);
  const flag = (f: Field) => ({
    'aria-invalid': error(f) ? (true as const) : undefined,
    'aria-describedby': error(f) ? `${f}-error` : undefined,
    // Once they've tried to send, leaving a field checks it; before that, nobody is told off for not having typed yet.
    onBlur: () => {
      if (tried && live[f]) setCalled((c) => ({ ...c, [f]: true }));
    },
  });
  const say = (kind: 'error' | 'ok', text: string, fallback?: boolean) =>
    setNote((n) => ({ kind, text, fallback, n: (n?.n ?? 0) + 1 }));

  // A small shake of the button: it heard the press and said no.
  const refuse = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    send.current?.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }],
      { duration: 380, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    setNote(null);

    const wrong = FIELDS.filter((f) => live[f]);
    if (wrong.length) {
      setCalled(Object.fromEntries(wrong.map((f) => [f, true])));
      say('error', `${COUNT[wrong.length]} to fix above before this can go.`);
      document.getElementById(wrong[0])?.focus();
      refuse();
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
      for (const [k, v] of Object.entries(whereFrom())) if (v) body.append(k, v);

      const res = await fetch(ENDPOINT, {
        method: 'POST',
        body,
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as { book?: string };
        if (data.book) setBook(data.book);
        await beat;
        setLeaving(true);
        window.setTimeout(() => setSent(true), 520);
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      await beat;
      say(
        'error',
        res.status === 429
          ? 'Too many messages came from your connection in a short time, so this form is paused for a while.'
          : res.status >= 500
            ? 'Something broke on our side, not yours.'
            : (data.error ?? 'It didn’t go through.'),
        true,
      );
      refuse();
    } catch {
      await beat;
      say('error', 'It couldn’t reach us. Check your connection and try again.', true);
      refuse();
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
            <span>We got your message.</span>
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
        {book && (
          <a className="s-sent-book" href={book} target="_blank" rel="noopener noreferrer">
            Book a 30-minute call now <span aria-hidden="true">&rarr;</span>
          </a>
        )}
        <p className="s-sent-note">
          {book ? 'You can also expect an email from us within a day.' : 'One of us will reply within a day.'} Look for a message from hello@ocelabs.xyz.
          If you don&apos;t see it, check your spam folder.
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
          {...flag('name')}
          onChange={(e) => setName(e.target.value)}
        />
        <Reveal show={Boolean(error('name'))}>
          <p className="field-error" id="name-error">
            {error('name')}
          </p>
        </Reveal>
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
          {...flag('email')}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Reveal show={Boolean(error('email'))}>
          <p className="field-error" id="email-error">
            {error('email')}
          </p>
        </Reveal>
      </div>

      <div className="field">
        <label htmlFor="message">Message</label>
        <textarea
          id="message"
          name="message"
          rows={5}
          placeholder="Tell us what you need help with"
          value={message}
          {...flag('message')}
          onChange={(e) => setMessage(e.target.value)}
        />
        <Reveal show={Boolean(error('message'))}>
          <p className="field-error" id="message-error">
            {error('message')}
          </p>
        </Reveal>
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

      <button ref={send} type="submit" className="block block--primary s-send" data-sending={sending} disabled={sending} data-lean="6">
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

      <div className="form-note" id="form-note" data-kind={note?.kind} role="status" aria-live="polite">
        {note && (
          <p key={note.n} className="form-note-in">
            {note.fallback && <span className="form-note-k">We couldn’t send that. </span>}
            {note.text}
            {note.fallback && (
              <>
                {' '}
                Your message is still here, so you can try again, or{' '}
                <a href={mailto(name, message)}>email it to us instead</a>.
              </>
            )}
          </p>
        )}
      </div>

      <p className="contact-direct">
        Or email <a href="mailto:hello@ocelabs.xyz">hello@ocelabs.xyz</a>
      </p>
    </form>
  );
}
