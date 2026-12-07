'use server';

import { headers } from 'next/headers';
import { ClientError, signProposal } from '@/lib/studio';

/** `field` names the input the error is about, so the form can mark it and move focus there. */
export type SignState = { ok?: boolean; error?: string; field?: 'name' | 'email' | 'agree' };

export async function sign(_prev: SignState, form: FormData): Promise<SignState> {
  const token = String(form.get('token') ?? '');
  const name = String(form.get('name') ?? '').trim();
  const email = String(form.get('email') ?? '').trim();
  const agree = form.get('agree') === 'on';
  if (name.length < 2) return { field: 'name', error: 'Type your full name as it should appear on the agreement.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { field: 'email', error: email ? 'That email looks unfinished. Check for a missing @ or ending, like .com.' : 'Add the email address we should send the signed copy to.' };
  }
  if (!agree) {
    return { field: 'agree', error: 'Tick the box to confirm you have read the agreement and mean to sign it electronically.' };
  }

  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
  const ua = (h.get('user-agent') || 'unknown').slice(0, 300);
  try {
    await signProposal(token, { name, email, ip, ua });
    return { ok: true };
  } catch (e) {
    if (e instanceof ClientError) return { error: e.message };
    console.error('sign: could not record the signature', e);
    return {
      error:
        'We couldn’t record your signature just now, so nothing has been signed yet. Try again in a minute. If it keeps happening, reply to our email and we’ll sort it out.',
    };
  }
}
