'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth';
import { STAGES, type Stage } from '@/lib/db/schema';
import type { AutoKind } from '@/lib/flow';
import * as S from '@/lib/studio';
import { draftRecap, type RecapDraft } from '@/lib/recap';
import { QUESTIONS } from '@/app/q/[token]/questions';

/*
 * Buttons on the lead page. Each one is a workflow step from lib/studio.ts;
 * this file only reads the form and reports back.
 */

export type ActionState = { ok?: string; error?: string };

const AUTO_KINDS: AutoKind[] = ['A2', 'closeLost', 'Qnudge', 'C5', 'C12', 'expire', 'F', 'I'];

async function run(id: string, fn: () => Promise<string>): Promise<ActionState> {
  await requireSession(`/studio/leads/${id}`);
  try {
    const ok = await fn();
    revalidatePath(`/studio/leads/${id}`);
    revalidatePath('/studio');
    return { ok };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Something went wrong.' };
  }
}

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

type Get = (k: string) => string;
const getter = (f: FormData): Get => (k) => str(f, k);

/** The email as one of us edited it, if it was opened as a draft first. */
function override(f: FormData): S.Override {
  const subject = str(f, '_subject');
  const text = String(f.get('_body') ?? '');
  return subject || text.trim() ? { subject, text } : undefined;
}

/* Each reads the fields its button carries; shared by sending and by "Write the email". */

function parseRecap(get: Get): S.RecapInput | string {
  const bullets = [1, 2, 3, 4].map((n) => get(`b${n}`)).filter(Boolean);
  if (bullets.length < 2) return 'Add at least two recap points.';
  const prefill: Record<string, string> = {};
  for (const q of QUESTIONS.flatMap((g) => g.items)) {
    const v = get(`pre_${q.id}`);
    if (v) prefill[q.id] = v.slice(0, 4000);
  }
  return {
    bullets,
    packageLabel: get('packageLabel') || 'Website Package',
    range: get('range') || '$5,000 to $10,000',
    weeks: get('weeks') || '4 to 6 weeks',
    prefill,
  };
}

function parseExtras(get: Get) {
  const extras: Array<{ label: string; amount: number }> = [];
  for (const n of [1, 2, 3]) {
    const label = get(`co${n}`);
    const amount = Number(get(`co${n}a`));
    if (label && amount > 0) extras.push({ label, amount: Math.round(amount) });
  }
  return extras;
}

function parseLaunch(get: Get): S.LaunchInput | string {
  const domain = get('domain');
  if (!domain) return 'Enter the live domain.';
  const opt = (k: string) => get(k) || undefined;
  return {
    domain,
    analyticsLink: opt('analyticsLink'),
    repoLink: opt('repoLink'),
    hostingLink: opt('hostingLink'),
    searchConsoleLink: opt('searchConsoleLink'),
    guideLink: opt('guideLink'),
  };
}

function parseRetainer(get: Get): { monthly: number; startAt: Date } | string {
  const monthly = Number(get('monthly'));
  const startAt = new Date(`${get('startAt')}T12:00:00`);
  if (!(monthly > 0)) return 'Enter a monthly price.';
  if (Number.isNaN(startAt.getTime())) return 'Pick a start date.';
  return { monthly, startAt };
}

const DRAFTABLE: S.DraftKind[] = ['emailA', 'emailA2', 'recap', 'stagingApproved', 'launched', 'retainerStart'];

export type Preview = { to: string; subject: string; text: string; mustKeep?: string } | { error: string };

/** "Write the email": the exact email the button would send, to read and edit first. Sends nothing. */
export async function previewAction(id: string, kind: string, fields: Record<string, string>): Promise<Preview> {
  await requireSession(`/studio/leads/${id}`);
  if (!DRAFTABLE.includes(kind as S.DraftKind)) return { error: 'This step has no email to write.' };
  const get: Get = (k) => String(fields[k] ?? '').trim();
  try {
    const input: Parameters<typeof S.previewEmail>[2] = {};
    if (kind === 'emailA') input.topic = get('topic');
    if (kind === 'recap') {
      const r = parseRecap(get);
      if (typeof r === 'string') return { error: r };
      input.recap = r;
    }
    if (kind === 'stagingApproved') input.extras = parseExtras(get);
    if (kind === 'launched') {
      const r = parseLaunch(get);
      if (typeof r === 'string') return { error: r };
      input.launch = r;
    }
    if (kind === 'retainerStart') {
      const r = parseRetainer(get);
      if (typeof r === 'string') return { error: r };
      Object.assign(input, r);
    }
    const p = await S.previewEmail(id, kind as S.DraftKind, input);
    return { to: p.to, subject: p.mail.subject, text: p.mail.text, mustKeep: p.mustKeep };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not write the email.' };
  }
}

export async function act(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = str(form, 'id');
  const what = str(form, 'action');
  const get = getter(form);
  const edited = override(form);

  switch (what) {
    case 'emailA':
      return run(id, async () => ((await S.sendEmailA(id, str(form, 'topic'), edited)) ? 'Email A sent.' : 'Gmail is not connected; nothing sent.'));
    case 'emailA2':
      return run(id, async () => ((await S.sendEmailA2(id, edited)) ? 'Nudge sent.' : 'Gmail is not connected; nothing sent.'));
    case 'bookCall': {
      const at = new Date(str(form, 'callAt'));
      if (Number.isNaN(at.getTime())) return { error: 'Pick a date and time for the call.' };
      return run(id, async () => {
        await S.bookCall(id, at);
        return 'Call booked.';
      });
    }
    case 'recap': {
      const recap = parseRecap(get);
      if (typeof recap === 'string') return { error: recap };
      return run(id, async () => {
        const ok = await S.sendRecap(id, recap, edited);
        return ok ? 'Recap sent with the questionnaire link.' : 'Gmail is not connected; the questionnaire link is on this page.';
      });
    }
    case 'proposal':
      return run(id, async () => {
        const r = await S.createAndSendProposal(id);
        return r.sent ? 'Proposal sent.' : `Proposal created (Gmail not connected). Link: ${S.proposalLink(r.proposal.token)}`;
      });
    case 'customPayment':
      return run(id, async () => {
        await S.sendCustomPayment(id, Number(str(form, 'stageIndex')));
        return 'Invoice sent for the selected payment.';
      });
    case 'brandFiles':
      return run(id, async () => {
        await S.markBrandFiles(id);
        return 'Brand files marked as received.';
      });
    case 'copy':
      return run(id, async () => {
        await S.markCopy(id);
        return 'Copy marked as received.';
      });
    case 'designApproved':
      return run(id, async () => {
        await S.approveDesign(id);
        return 'Design approved.';
      });
    case 'stagingApproved': {
      const extras = parseExtras(get);
      return run(id, async () => {
        await S.approveStaging(id, extras, edited);
        return 'Staging approved. Check the payment schedule for any invoice to send.';
      });
    }
    case 'launched': {
      const launch = parseLaunch(get);
      if (typeof launch === 'string') return { error: launch };
      return run(id, async () => {
        await S.markLaunched(id, launch, edited);
        return 'Handover email sent. The fix-period email is drafted for you when it ends.';
      });
    }
    case 'retainerStart': {
      const r = parseRetainer(get);
      if (typeof r === 'string') return { error: r };
      return run(id, async () => {
        await S.startRetainer(id, r.monthly, r.startAt, edited);
        return 'Retainer started. The client has the confirmation; Stripe sends the first invoice on the start date.';
      });
    }
    case 'retainerStop':
      return run(id, async () => {
        const until = await S.stopRetainer(id);
        return `Cancelled. It runs until ${until.toDateString()}; the client has been told.`;
      });
    case 'closeWon':
      return run(id, async () => {
        await S.closeLead(id, true);
        return 'Closed, won.';
      });
    case 'closeLost':
      return run(id, async () => {
        await S.closeLead(id, false);
        return 'Closed, lost.';
      });
    case 'test': {
      const on = str(form, 'test') === '1';
      return run(id, async () => {
        await S.setTest(id, on);
        return on ? 'Marked as test. It stays out of the dashboard.' : 'No longer a test.';
      });
    }
    case 'delete': {
      const result = await run(id, async () => {
        await S.deleteLead(id);
        return 'Deleted.';
      });
      // The list just loses the row. The lead's own page has nothing left to
      // show, so it passes `then` to be sent on. redirect() throws to work,
      // which is why it sits outside run().
      const then = str(form, 'then');
      if (result.ok && then.startsWith('/')) redirect(then);
      return result;
    }
    case 'stage': {
      const stage = str(form, 'stage') as Stage;
      if (!STAGES.includes(stage)) return { error: 'Pick a stage.' };
      return run(id, async () => {
        await S.overrideStage(id, stage);
        return 'Stage updated.';
      });
    }
    case 'next': {
      const text = str(form, 'nextAction').slice(0, 200);
      const raw = str(form, 'nextActionAt');
      const at = raw ? new Date(raw) : null;
      if (at && Number.isNaN(at.getTime())) return { error: 'That date did not read.' };
      return run(id, async () => {
        await S.setNext(id, text || null, at);
        return text ? 'Next step saved.' : 'Next step cleared.';
      });
    }
    case 'skip':
    case 'unskip': {
      const kind = str(form, 'kind') as AutoKind;
      if (!AUTO_KINDS.includes(kind)) return { error: 'Nothing to skip.' };
      return run(id, async () => {
        await S.setSkip(id, kind, what === 'skip');
        return what === 'skip' ? 'Skipped. It won\'t go out.' : 'Back on. It goes out as planned.';
      });
    }
    case 'notes':
      return run(id, async () => {
        await S.setNotes(id, str(form, 'notes'));
        return 'Notes saved.';
      });
    case 'details':
      return run(id, async () => {
        await S.setDetails(id, {
          name: str(form, 'name'),
          company: str(form, 'company'),
          email: str(form, 'email'),
          source: str(form, 'source'),
          budget: str(form, 'budget'),
        });
        return 'Details saved.';
      });
    default:
      return { error: 'Unknown action.' };
  }
}

/** Autosave while on the call. Only question ids, the call notes and the recap draft are kept. */
export async function saveCallAction(id: string, raw: Record<string, string>): Promise<{ ok: true } | { error: string }> {
  await requireSession(`/studio/leads/${id}`);
  const keys = new Set<string>([...QUESTIONS.flatMap((g) => g.items).map((q) => q.id), S.CALL_NOTES, ...S.RECAP_KEYS]);
  const answers: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const t = typeof v === 'string' ? v.trim() : '';
    if (keys.has(k) && t) answers[k] = t.slice(0, k === S.CALL_NOTES ? 20000 : 4000);
  }
  try {
    await S.saveCallAnswers(id, answers);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not save.' };
  }
}

/**
 * The on-call answers and the call notes → the recap form's fields. A draft,
 * nothing is sent. Answers are passed as question and answer so the drafter
 * knows which is which.
 */
export async function draftRecapAction(id: string, answers: Record<string, string>): Promise<RecapDraft | { error: string }> {
  await requireSession(`/studio/leads/${id}`);
  const qa = QUESTIONS.flatMap((g) => g.items)
    .filter((q) => answers[q.id]?.trim())
    .map((q) => `Q: ${q.text}\nA: ${answers[q.id].trim()}`);
  const notes = answers[S.CALL_NOTES]?.trim();
  const text = [...qa, ...(notes ? [`Call notes:\n${notes}`] : [])].join('\n\n');
  try {
    return await draftRecap(text);
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not draft the recap.' };
  }
}
