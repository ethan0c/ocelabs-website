'use client';

import { startTransition, useActionState, useEffect } from 'react';
import { sign, type SignState } from './actions';

export default function SignForm({
  token,
  name,
  email,
  client,
  after,
}: {
  token: string;
  name: string;
  email: string;
  client: string;
  /** What happens next, worked out from the payment schedule. */
  after: string;
}) {
  const [state, action, pending] = useActionState<SignState, FormData>(sign, {});
  const flag = (f: NonNullable<SignState['field']>) =>
    state.field === f ? { 'aria-invalid': true as const, 'aria-describedby': 'sign-note' } : {};

  // Move to the field the refusal is about. A new state object each time, so a second refusal moves again.
  useEffect(() => {
    if (state.field) document.getElementById(`sign-${state.field}`)?.focus();
  }, [state]);

  // Sent by hand rather than through <form action>, which would clear the
  // ticked box and the typed name after a send that comes back with an error.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  }

  if (state.ok) {
    return (
      <div className="sign-done">
        <p className="eyebrow">Signed</p>
        <h2 className="h2">Thank you. A signed copy is on its way to your inbox.</h2>
        <p className="lede">{after}</p>
        <a className="block" href={`/p/${token}/pdf`}>
          Download the signed PDF
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="sign-form" id="sign">
      <input type="hidden" name="token" value={token} />
      <p className="eyebrow">Sign</p>
      <h2 className="h2">Accept on behalf of {client}.</h2>
      <div className="field">
        <label htmlFor="sign-name">Full name</label>
        <input id="sign-name" name="name" type="text" defaultValue={name} autoComplete="name" required {...flag('name')} />
      </div>
      <div className="field">
        <label htmlFor="sign-email">Email for the signed copy</label>
        <input id="sign-email" name="email" type="email" defaultValue={email} autoComplete="email" required {...flag('email')} />
      </div>
      <label className="sign-agree">
        <input id="sign-agree" type="checkbox" name="agree" required {...flag('agree')} />
        <span>
          I have read this agreement, I have authority to accept it for {client}, and I agree that
          typing my name here is my electronic signature.
        </span>
      </label>
      <button type="submit" className="block block--primary" disabled={pending}>
        {pending ? 'Signing' : 'Sign and accept'} <span className="arrow" aria-hidden="true">&rarr;</span>
      </button>
      <div className="form-note" id="sign-note" data-kind={state.error ? 'error' : undefined} role="status" aria-live="polite">
        {state.error && <p key={state.error + (state.field ?? '')} className="form-note-in">{state.error}</p>}
      </div>
    </form>
  );
}
