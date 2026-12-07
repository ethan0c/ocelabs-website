'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Reveal from '@/components/studio/Reveal';
import { act, previewAction } from './actions';

/*
 * An email a studio button sends, opened as a draft first. Sits inside a
 * form whose fields the email is written from (the recap points, the live
 * domain). "Write the email" shows exactly what will go out; edit it, then
 * Send, with a few seconds to take it back. Edits are kept on this computer
 * until it's sent, so a reload loses nothing.
 */

const UNDO_SECONDS = 5;

type Mail = { subject: string; text: string };
type Open = { kind: 'open'; to: string; base: Mail; mail: Mail; mustKeep?: string; restored: boolean };
type Stage =
  | { kind: 'closed' }
  | Open
  | { kind: 'counting'; left: number; back: Open }
  | { kind: 'done'; message: string };

const fieldsOf = (form: HTMLFormElement | null) => {
  const out: Record<string, string> = {};
  if (form) for (const [k, v] of new FormData(form)) if (typeof v === 'string') out[k] = v;
  return out;
};

export default function EmailDraft({
  id,
  kind,
  write = 'Write the email',
  send = 'Send',
  gmail,
  quiet,
  bare,
  children,
}: {
  id: string;
  /** The action name in actions.ts; also which email it is. */
  kind: string;
  write?: string;
  send?: string;
  /** Without Gmail the step still happens and the email is logged, not sent. */
  gmail: boolean;
  /** A plain button rather than the primary one, for a step that isn't the main one. */
  quiet?: boolean;
  /** Already inside a form (the recap): use that one's fields instead of wrapping its own. */
  bare?: boolean;
  /** The fields the email is written from. */
  children?: React.ReactNode;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [stage, setStage] = useState<Stage>({ kind: 'closed' });
  const [error, setError] = useState<string | null>(null);
  const [writing, startWriting] = useTransition();
  const [sending, startSending] = useTransition();
  const key = `oce:draft:${id}:${kind}`;
  const form = () => anchor.current?.closest('form') ?? null;

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  // Grow the body to fit, so the whole email reads without a scrollbar.
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  });

  const open = () => {
    setError(null);
    startWriting(async () => {
      const r = await previewAction(id, kind, fieldsOf(form()));
      if ('error' in r) {
        setError(r.error);
        return;
      }
      const base = { subject: r.subject, text: r.text };
      let mail = base;
      let restored = false;
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as { base: Mail; mail: Mail } | null;
        // Only if it was edited from this same template; otherwise the fields changed since.
        if (saved && saved.base.text === base.text && saved.base.subject === base.subject) {
          mail = saved.mail;
          restored = true;
        }
      } catch {
        /* Private mode or bad JSON: start from the template. */
      }
      setStage({ kind: 'open', to: r.to, base, mail, mustKeep: r.mustKeep, restored });
    });
  };

  const edit = (patch: Partial<Mail>) => {
    if (stage.kind !== 'open') return;
    const mail = { ...stage.mail, ...patch };
    setStage({ ...stage, mail, restored: false });
    try {
      localStorage.setItem(key, JSON.stringify({ base: stage.base, mail }));
    } catch {
      /* Not kept; still sends. */
    }
  };

  const reset = () => {
    if (stage.kind !== 'open') return;
    try {
      localStorage.removeItem(key);
    } catch {}
    setStage({ ...stage, mail: stage.base, restored: false });
  };

  const missing = stage.kind === 'open' && stage.mustKeep && !stage.mail.text.includes(stage.mustKeep) ? stage.mustKeep : null;
  const empty = stage.kind === 'open' && (!stage.mail.subject.trim() || !stage.mail.text.trim());

  const go = () => {
    if (stage.kind !== 'open' || missing || empty) return;
    const mail = stage.mail;
    const edited = mail.subject !== stage.base.subject || mail.text !== stage.base.text;
    const back = stage;
    let left = UNDO_SECONDS;
    setStage({ kind: 'counting', left, back });
    timer.current = setInterval(() => {
      left -= 1;
      if (left > 0) {
        setStage({ kind: 'counting', left, back });
        return;
      }
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
      const data = new FormData(form() ?? undefined);
      data.set('id', id);
      data.set('action', kind);
      // Only an edited email is sent as an override; untouched, the server writes it fresh.
      if (edited) {
        data.set('_subject', mail.subject);
        data.set('_body', mail.text);
      }
      startSending(async () => {
        const r = await act({}, data);
        if (r.error) {
          setStage(back);
          setError(r.error);
          return;
        }
        try {
          localStorage.removeItem(key);
        } catch {}
        setStage({ kind: 'done', message: r.ok ?? 'Sent.' });
      });
    }, 1000);
  };

  const undo = (back: Open) => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setStage(back);
  };

  const ui = (
    <div ref={anchor} className="draft">
      <Reveal show={stage.kind === 'closed'}>
        <button type="button" className={`btn${quiet ? '' : ' btn--primary'}`} onClick={open} disabled={writing}>
          {writing ? 'Writing…' : write}
        </button>
      </Reveal>

      <Reveal show={stage.kind === 'open'}>
        {stage.kind === 'open' && (
        <div className="draft-box" role="group" aria-label="Email draft">
          <div className="draft-head">
            <span className="qt-label">To</span>
            <span>{stage.to}</span>
            {stage.restored && <span className="qt-hint">Your edits, restored</span>}
          </div>
          <input
            className="draft-subject"
            value={stage.mail.subject}
            onChange={(e) => edit({ subject: e.target.value })}
            aria-label="Subject"
          />
          <textarea
            ref={body}
            className="draft-body"
            value={stage.mail.text}
            onChange={(e) => edit({ text: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                go();
              }
            }}
            aria-label="Email"
            spellCheck
          />
          <Reveal show={Boolean(missing)}>
            <p className="form-note" data-kind="error" role="alert">
              Keep this link in the email: {missing}
            </p>
          </Reveal>
          <div className="draft-bar">
            <button type="button" className="btn btn--primary" onClick={go} disabled={Boolean(missing || empty) || sending}>
              {gmail ? send : `${send} (logs it; Gmail isn't connected)`}
            </button>
            <span className="qt-hint">⌘↵</span>
            <button type="button" className="ulink ulink--muted qt-inline" onClick={reset} disabled={stage.mail === stage.base}>
              Back to the template
            </button>
            <button type="button" className="ulink ulink--muted qt-inline" onClick={open} disabled={writing}>
              {writing ? 'Rewriting…' : 'Rewrite from the fields'}
            </button>
            <button type="button" className="ulink ulink--muted qt-inline" onClick={() => setStage({ kind: 'closed' })}>
              Close
            </button>
          </div>
        </div>
        )}
      </Reveal>

      <Reveal show={stage.kind === 'counting'}>
        {stage.kind === 'counting' && (
        <p className="draft-count" role="status">
          {sending ? 'Sending…' : `Sending in ${stage.left}…`}
          {!sending && (
            <button type="button" className="btn btn--sm" onClick={() => undo(stage.back)}>
              Undo
            </button>
          )}
        </p>
        )}
      </Reveal>

      <Reveal show={stage.kind === 'done'}>
        {stage.kind === 'done' && (
        <p className="form-note act-note" data-kind="ok" role="status">
          {stage.message}
        </p>
        )}
      </Reveal>

      <Reveal show={Boolean(error)}>
        <p className="form-note act-note" data-kind="error" role="alert">
          {error}
        </p>
      </Reveal>
    </div>
  );

  if (bare) return ui;
  // Enter in a field mustn't submit anything: sending only happens from the draft.
  return (
    <form className="act" onSubmit={(e) => e.preventDefault()}>
      {children}
      {ui}
    </form>
  );
}
