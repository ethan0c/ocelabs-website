import type { Stage } from '@/lib/db/schema';
import { PROPOSAL_VALID_DAYS, WARRANTY_DAYS, warrantyDays, type Kind } from '@/lib/pricing';

/*
 * Where a lead is and what happens next, as plain functions of its row and
 * its event log, so they can be tested without a database.
 *
 * The 11 stages in the database stay as they are; the studio shows them as
 * six phases. The daily job (runDaily in lib/studio.ts) and the studio UI
 * both read `upcoming` below, so what the page says will go out is exactly
 * what the job sends.
 */

const DAY = 86400_000;

/** n business days after d (Mon–Fri; holidays are not modelled). */
export function addBusinessDays(d: Date, n: number) {
  const out = new Date(d);
  let left = n;
  while (left > 0) {
    out.setDate(out.getDate() + 1);
    const day = out.getDay();
    if (day !== 0 && day !== 6) left--;
  }
  return out;
}

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

/* ── Phases ────────────────────────────────────────────────────────────── */

export const PHASES = ['inquiry', 'call', 'quote', 'proposal', 'build', 'live'] as const;
export type Phase = (typeof PHASES)[number];

export const PHASE_LABEL: Record<Phase, string> = {
  inquiry: 'Inquiry',
  call: 'Call',
  quote: 'Quote',
  proposal: 'Proposal',
  build: 'Build',
  live: 'Live',
};

const STAGE_PHASE: Record<Stage, Phase | 'lost'> = {
  new: 'inquiry',
  call_booked: 'call',
  recap_sent: 'quote',
  proposal_sent: 'proposal',
  signed: 'build',
  kickoff: 'build',
  building: 'build',
  review: 'build',
  launched: 'live',
  closed_won: 'live',
  closed_lost: 'lost',
};

export function phaseOf(stage: Stage): Phase | 'lost' {
  return STAGE_PHASE[stage];
}

/* ── What goes out on its own ──────────────────────────────────────────── */

/** The fields of a lead the timing rules read. */
export type FlowLead = {
  stage: Stage;
  createdAt: Date;
  closedAt: Date | null;
  questionnaireAt: Date | null;
  questionnaireToken: string | null;
  kickoffAt: Date | null;
  handoverAt: Date | null;
  quote: { kind: Kind } | null;
};

export type FlowEvent = { kind: string; at: Date };

/** The newest proposal that is out with the client, if any. */
export type FlowProposal = { sentAt: Date | null; expiresAt: Date; status: string; viewedAt?: Date | null } | null;

export type AutoKind = 'A2' | 'closeLost' | 'Qnudge' | 'C5' | 'C12' | 'expire' | 'F' | 'I';

export type Upcoming = {
  kind: AutoKind;
  /** For F, the week number; the log key is `F:<week>`. */
  week?: number;
  label: string;
  /** What happens: an email sent, a Gmail draft made, or a change on the lead. */
  does: 'send' | 'draft' | 'change';
  at: Date;
  /** One of us said not to. The job passes over it. */
  skipped: boolean;
  /** Whether Skip is offered. Drafts and expiry aren't skippable: they never reach the client on their own. */
  skippable: boolean;
};

const LABEL: Record<AutoKind, string> = {
  A2: 'Second nudge to book a call (A2)',
  closeLost: 'Closes as lost, no reply',
  Qnudge: 'Questionnaire nudge',
  C5: 'Proposal nudge, day 5',
  C12: 'Proposal nudge, day 12',
  expire: 'Proposal expires',
  F: 'Friday update, drafted in Gmail',
  I: 'Fix-period email, drafted in Gmail',
};

const first = (evs: FlowEvent[], kind: string) =>
  evs.filter((e) => e.kind === kind).sort((a, b) => a.at.getTime() - b.at.getTime())[0];

/** Skipped when the newest skip/unskip for that kind is a skip. */
export function isSkipped(evs: FlowEvent[], kind: string) {
  const last = evs
    .filter((e) => e.kind === `skip:${kind}` || e.kind === `unskip:${kind}`)
    .sort((a, b) => b.at.getTime() - a.at.getTime())[0];
  return last?.kind === `skip:${kind}`;
}

/** The Friday on or after d, at 00:00. */
function fridayOnOrAfter(d: Date) {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  out.setDate(out.getDate() + ((5 - out.getDay() + 7) % 7));
  return out;
}

/**
 * Everything the daily job will do to this lead, soonest first. An item
 * whose `at` has passed is due: the job does it on its next run.
 */
export function upcoming(lead: FlowLead, evs: FlowEvent[], p: FlowProposal, now: Date): Upcoming[] {
  if (lead.closedAt) return [];
  const out: Upcoming[] = [];
  const has = (k: string) => evs.some((e) => e.kind === k);
  const add = (kind: AutoKind, at: Date, does: Upcoming['does'], extra: Partial<Upcoming> = {}) =>
    out.push({
      kind,
      at,
      does,
      label: LABEL[kind],
      skipped: isSkipped(evs, kind),
      skippable: does !== 'draft' && kind !== 'expire',
      ...extra,
    });

  if (lead.stage === 'new') {
    const a = first(evs, 'email:A');
    const a2 = first(evs, 'email:A2');
    // Timed from when A went out, not from the inquiry: A sent late by hand
    // shouldn't be followed by A2 the next morning.
    if (a && !a2) add('A2', addBusinessDays(a.at, 3), 'send');
    if (a2) add('closeLost', addDays(a2.at, 7), 'change');
  }

  if (lead.stage === 'recap_sent' && !lead.questionnaireAt && lead.questionnaireToken) {
    const b = first(evs, 'email:B');
    if (b && !has('email:Qnudge')) add('Qnudge', addBusinessDays(b.at, 5), 'send');
  }

  if (lead.stage === 'proposal_sent' && p?.status === 'sent' && p.sentAt) {
    // One step a run, in this order, as the job has always done.
    const at5 = addDays(p.sentAt, 5);
    const at12 = addDays(p.sentAt, 12);
    const atExpire = addDays(p.sentAt, PROPOSAL_VALID_DAYS);
    if (!has('email:C5') && !has('email:C12')) add('C5', at5, 'send');
    if (!has('email:C12')) add('C12', at12, 'send');
    add('expire', atExpire, 'change');
  }

  if ((lead.stage === 'building' || lead.stage === 'review') && lead.kickoffAt) {
    const friday = fridayOnOrAfter(now);
    // The week number the job will use: from now on a Friday, else midday that Friday.
    const ref = now.getDay() === 5 ? now.getTime() : friday.getTime() + DAY / 2;
    const week = Math.max(1, Math.ceil((ref - lead.kickoffAt.getTime()) / (7 * DAY)));
    if (!has(`draft:F:${week}`)) add('F', friday, 'draft', { week });
  }

  if (lead.stage === 'launched' && lead.handoverAt && !has('draft:I')) {
    add('I', addDays(lead.handoverAt, lead.quote ? warrantyDays(lead.quote.kind) : WARRANTY_DAYS), 'draft');
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/**
 * What the job does today, at most one thing per lead, in the order it has
 * always checked them: the proposal expiring wins over its nudges, and a
 * later nudge over an earlier one.
 */
export function dueToday(items: Upcoming[], now: Date): Upcoming | null {
  const due = items.filter((u) => !u.skipped && u.at.getTime() <= now.getTime());
  if (!due.length) return null;
  const order: AutoKind[] = ['expire', 'C12', 'C5', 'closeLost', 'A2', 'Qnudge', 'F', 'I'];
  return due.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0];
}

/* ── Today ─────────────────────────────────────────────────────────────── */

export type TodayLead = FlowLead & {
  id: string;
  name: string | null;
  company: string | null;
  email: string;
  test: boolean;
  nextAction: string | null;
  nextActionAt: Date | null;
  callAt: Date | null;
  hasQuote: boolean;
};

export type TodayItem = {
  leadId: string;
  lead: string;
  why: string;
  /** Needs one of us (urgent), or just worth knowing (calm). */
  tone: 'urgent' | 'calm';
  when: Date | null;
  /** The one button. `tab` opens the lead on that tab. */
  action: { label: string; tab: 'now' | 'quote' | 'proposal' };
  /** A calm item about an automatic email can be skipped from the list. */
  skip?: AutoKind;
};

const nameOf = (l: TodayLead) => l.company || l.name || l.email;

/**
 * What needs one of us now, one row per lead, urgent first. A lead with
 * nothing to do but an automatic email in the next day shows calm, with Skip.
 */
export function todayItems(
  rows: Array<{ lead: TodayLead; events: FlowEvent[]; proposal: FlowProposal }>,
  now: Date,
): TodayItem[] {
  const soon = now.getTime() + DAY;
  const items: TodayItem[] = [];
  for (const { lead, events, proposal } of rows) {
    if (lead.closedAt || lead.test) continue;
    const base = { leadId: lead.id, lead: nameOf(lead) };
    const due = lead.nextActionAt && lead.nextActionAt.getTime() <= now.getTime();

    if (lead.stage === 'call_booked' && lead.callAt && lead.callAt.getTime() <= now.getTime()) {
      items.push({ ...base, why: 'Call is done. Write the recap and send the questionnaire.', tone: 'urgent', when: lead.callAt, action: { label: 'Write the recap', tab: 'now' } });
      continue;
    }
    if (lead.stage === 'recap_sent' && lead.questionnaireAt) {
      items.push({ ...base, why: lead.hasQuote ? 'Questionnaire is back and the quote is saved. Send the proposal.' : 'Questionnaire is back. The quote is due.', tone: 'urgent', when: lead.questionnaireAt, action: lead.hasQuote ? { label: 'Send proposal', tab: 'proposal' } : { label: 'Open quote', tab: 'quote' } });
      continue;
    }
    if (lead.stage === 'proposal_sent' && proposal?.viewedAt && proposal.sentAt && now.getTime() - proposal.sentAt.getTime() >= 3 * DAY) {
      const days = Math.floor((now.getTime() - proposal.sentAt.getTime()) / DAY);
      items.push({ ...base, why: `Opened the proposal, not signed after ${days} days. Worth a call.`, tone: 'urgent', when: proposal.viewedAt, action: { label: 'Open', tab: 'now' } });
      continue;
    }
    if (due && lead.nextAction) {
      items.push({ ...base, why: lead.nextAction, tone: 'urgent', when: lead.nextActionAt, action: { label: 'Open', tab: 'now' } });
      continue;
    }
    const next = upcoming(lead, events, proposal, now).find((u) => !u.skipped && u.at.getTime() <= soon);
    if (next) {
      items.push({ ...base, why: `${next.label} ${next.does === 'draft' ? 'is drafted' : 'goes out'} on its own.`, tone: 'calm', when: next.at, action: { label: 'Open', tab: 'now' }, ...(next.skippable ? { skip: next.kind } : {}) });
    }
  }
  return items.sort((a, b) => (a.tone === b.tone ? (a.when?.getTime() ?? 0) - (b.when?.getTime() ?? 0) : a.tone === 'urgent' ? -1 : 1));
}
