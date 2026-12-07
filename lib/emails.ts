/*
 * The client-facing emails from client-workflow.txt, Part 3: warm but
 * professional, first person, full sentences, one thing per email.
 * Anything only a human can write (the recap bullets, the Friday lists, the
 * day-30 observation) is a parameter or is left for a draft.
 *
 * Sent from "OCE Labs <hello@ocelabs.xyz>", so subjects don't repeat the name.
 */

import { usd, weeksLabel, type Quote } from '@/lib/pricing';

export type Email = { subject: string; text: string };

/** First name, first letter capitalised however they typed it. "there" if unknown. */
export function first(name?: string | null) {
  const w = name?.trim().split(/\s+/)[0];
  if (!w) return 'there';
  return w.charAt(0).toUpperCase() + w.slice(1);
}

/**
 * "Best," then the person and the studio. A signer that already names
 * the studio ("The OCE Labs team") stands on its own.
 */
const sign = (signer: string) => {
  const who = signer.trim() || 'The OCE Labs team';
  return `\n\nBest,\n${who}${/oce labs/i.test(who) ? '' : '\nOCE Labs'}\nocelabs.xyz`;
};

/** "September 29", or "September 29, 2027" when it isn't this year. */
export function fmtDate(d: Date) {
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}

const bullets = (items: string[]) => items.map((b) => `• ${b}`).join('\n');

/* ── A: reply to an inquiry ──────────────────────────────────────────────── */

export function emailA(o: { name?: string | null; topic: string; calLink: string; signer: string }): Email {
  return {
    subject: 'Re: your project',
    text:
      `Hi ${first(o.name)},\n\n` +
      `Thanks for telling us about ${o.topic}.\n\n` +
      `Let's have a 30-minute call. I'd like to hear what you need, talk through whether we're a good fit, and give you a rough price range. You can pick a time here:\n\n` +
      `${o.calLink}\n\n` +
      `If none of those times work, reply with a few that do and I'll find one that works for us both.` +
      sign(o.signer),
  };
}

export function emailA2(o: { name?: string | null; calLink: string; signer: string }): Email {
  return {
    subject: 'Re: your project',
    text:
      `Hi ${first(o.name)},\n\n` +
      `I wanted to make sure my last email reached you. If you'd still like to talk, you can book a call here:\n\n` +
      `${o.calLink}\n\n` +
      `If now isn't the right time, no worries. Just let me know.` +
      sign(o.signer),
  };
}

/* ── B: recap after the call ─────────────────────────────────────────────── */

export function emailB(o: {
  name?: string | null;
  bullets: string[];
  packageLabel: string;
  range: string;
  weeks: string;
  questionnaireLink: string;
  prefilled?: boolean;
  signer: string;
}): Email {
  return {
    subject: 'Recap from our call',
    text:
      `Hi ${first(o.name)},\n\n` +
      `Thanks for talking with me today. Here's what I took away from our call. Let me know if I missed anything:\n\n` +
      bullets(o.bullets) +
      `\n\nI think our ${o.packageLabel} is the right fit. Projects like this usually cost ${o.range} and take ${o.weeks} from the start date.\n\n` +
      `Next steps:\n` +
      `1. Fill out this short questionnaire. ${o.prefilled ? "I've added what we covered on the call, so please check those answers and fill in the rest" : 'It takes about fifteen minutes, and short answers are fine'}: ${o.questionnaireLink}\n` +
      `2. Within two business days of receiving it, I'll send you a fixed price, a launch date, and a short agreement you can sign online.\n` +
      `3. Once the agreement is signed and the deposit is paid, we begin.\n\n` +
      `The questionnaire page also explains how we work and what you'll receive at the end.` +
      sign(o.signer),
  };
}

export function emailQuestionnaireNudge(o: { name?: string | null; questionnaireLink: string; signer: string }): Email {
  return {
    subject: 'Re: Recap from our call',
    text:
      `Hi ${first(o.name)},\n\n` +
      `Just checking in about the questionnaire. Once you send it, I can give you a fixed price and launch date:\n\n` +
      `${o.questionnaireLink}\n\n` +
      `Brief answers are fine, and feel free to skip anything that doesn't apply.` +
      sign(o.signer),
  };
}

/* ── C: the proposal ─────────────────────────────────────────────────────── */

export function emailC(o: {
  name?: string | null;
  company: string;
  q: Quote;
  proposalLink: string;
  validUntil: Date | string;
  calLink: string;
  signer: string;
  timeline?: string;
  /** Whether the questionnaire is back: the opening thanks them for it only if so. */
  questionnaireDone?: boolean;
}): Email {
  const { q } = o;
  const pay = q.payments.map((p) => p.pct ? `${p.pct}% ${p.label.toLowerCase()}` : `${usd.format(p.amount)} ${p.label.toLowerCase()}`).join(', ');
  return {
    subject: `Proposal for ${o.company}`,
    text:
      `Hi ${first(o.name)},\n\n` +
      (o.questionnaireDone === false ? `Thanks for talking through your project with me. Your proposal is ready:\n\n` : `Thanks for filling out the questionnaire. Your proposal is ready:\n\n`) +
      `${o.proposalLink}\n\n` +
      `In summary:\n` +
      bullets([
        `What we're building: ${q.lines.map((l) => l.label).join(', ')}`,
        `Price: ${usd.format(q.total)}, fixed`,
        `Timeline: ${o.timeline || `${weeksLabel(q.weeks)} from the start date`}`,
        `Payment: ${pay}`,
      ]) +
      `\n\nThe page has everything you need to review, download, or sign the proposal. The price and start date are held until ${typeof o.validUntil === 'string' ? o.validUntil : fmtDate(o.validUntil)}.\n\n` +
      `If you have questions or would like to adjust anything, reply to this email or book a call: ${o.calLink}` +
      sign(o.signer),
  };
}

export const PROPOSAL_LINK_TOKEN = '{{proposal_link}}';
export const PROPOSAL_VALID_UNTIL_TOKEN = '{{valid_until}}';
export const PROPOSAL_BOOKING_LINK_TOKEN = '{{booking_link}}';

/** Editable Email C copy with tokens that are filled only when it is sent. */
export function emailCTemplate(o: Omit<Parameters<typeof emailC>[0], 'proposalLink' | 'validUntil' | 'calLink'>): Email {
  return emailC({
    ...o,
    proposalLink: PROPOSAL_LINK_TOKEN,
    validUntil: PROPOSAL_VALID_UNTIL_TOKEN,
    calLink: PROPOSAL_BOOKING_LINK_TOKEN,
  });
}

export function emailCWithEdits(
  o: Parameters<typeof emailC>[0],
  edits?: { subject?: string; body?: string } | null,
): Email {
  const base = emailCTemplate(o);
  const subject = edits?.subject || base.subject;
  const body = edits?.body || base.text;
  if (!body.includes(PROPOSAL_LINK_TOKEN)) throw new Error('The proposal email needs a {{proposal_link}}.');
  const replacements: Record<string, string> = {
    [PROPOSAL_LINK_TOKEN]: o.proposalLink,
    [PROPOSAL_VALID_UNTIL_TOKEN]: typeof o.validUntil === 'string' ? o.validUntil : fmtDate(o.validUntil),
    [PROPOSAL_BOOKING_LINK_TOKEN]: o.calLink,
  };
  return {
    subject: Object.entries(replacements).reduce((text, [token, value]) => text.split(token).join(value), subject),
    text: Object.entries(replacements).reduce((text, [token, value]) => text.split(token).join(value), body),
  };
}

export function emailCNudge(o: {
  name?: string | null;
  company: string;
  proposalLink: string;
  validUntil: Date;
  last: boolean;
  signer: string;
}): Email {
  return {
    subject: `Re: Proposal for ${o.company}`,
    text:
      `Hi ${first(o.name)},\n\n` +
      (o.last
        ? `A final reminder that the price and start date in your proposal are held until ${fmtDate(o.validUntil)}. After that, I'd need to prepare a new quote. If you'd like to go ahead, you can sign here:\n\n${o.proposalLink}\n\nWhatever you decide, thank you for considering us.`
        : `Just checking in on the proposal. If you have questions or want to change anything, reply here and we'll talk it through. If you're ready to go ahead, you can sign here:\n\n${o.proposalLink}`) +
      sign(o.signer),
  };
}

/* ── D: signed ───────────────────────────────────────────────────────────── */

export function emailD(o: {
  name?: string | null;
  depositAmount: number;
  full?: boolean;
  /** Paid before signing, on an invoice made by hand. */
  paidAlready?: number;
  balance?: number;
  customPaymentSchedule?: boolean;
  questionnaireDone: boolean;
  folderLink?: string | null;
  signer: string;
}): Email {
  const paid = (o.paidAlready ?? 0) > 0;
  return {
    subject: 'Welcome aboard: next steps',
    text:
      `Hi ${first(o.name)},\n\n` +
      `Thank you for signing. We're glad to be working with you, and your signed copy is attached.\n\n` +
      (paid
        ? `We've received your payment of ${usd.format(o.paidAlready!)}. Thank you.${o.balance ? o.customPaymentSchedule ? ` The remaining ${usd.format(o.balance)} follows the payment schedule in your signed proposal.` : ` The remaining ${usd.format(o.balance)} will be invoiced once you approve the finished site, before launch.` : ''}\n\n`
        : `You'll receive a separate email with the ${o.full ? 'invoice' : 'deposit invoice'} for ${usd.format(o.depositAmount)}. You can pay by bank transfer or card.\n\n`) +
      `We'll begin as soon as we have the following:\n` +
      bullets([
        paid ? 'The payment (done)' : o.full ? 'The payment' : 'The deposit',
        o.questionnaireDone ? 'The questionnaire (done)' : 'The questionnaire',
        'Your logo, brand files, and any photos you want used',
        'Any existing copy you want to keep',
      ]) +
      `\n\nYou can send files by replying to this email${o.folderLink ? ` or by uploading them to this folder: ${o.folderLink}` : ''}. Once everything is in, I'll confirm your start and launch dates.` +
      sign(o.signer),
  };
}

/* ── E: kickoff ──────────────────────────────────────────────────────────── */

export function emailE(o: {
  name?: string | null;
  company: string;
  kickoff: Date;
  launch: Date;
  contentDeadline: Date;
  /** When they see the first design: FIRST_LOOK_DAYS business days in. */
  firstLook?: Date;
  designReview: Date;
  stagingReview: Date;
  signer: string;
}): Email {
  return {
    subject: `Work on ${o.company} has started`,
    text:
      `Hi ${first(o.name)},\n\n` +
      `We have everything we need, so we're getting started today, ${fmtDate(o.kickoff)}. Here are the dates to keep handy:\n\n` +
      bullets([
        ...(o.firstLook ? [`First design: by ${fmtDate(o.firstLook)}`] : []),
        `Launch: ${fmtDate(o.launch)}`,
        `Content deadline: ${fmtDate(o.contentDeadline)}. Anything received after this date moves the launch back by the same number of days`,
        `Design review: around ${fmtDate(o.designReview)}`,
        `Review of the working site: around ${fmtDate(o.stagingReview)}`,
      ]) +
      `\n\nI'll send you an update every Friday covering what we finished, what's coming next, and anything we need from you.` +
      sign(o.signer),
  };
}

/* ── F: Friday update (drafted, never sent as is) ───────────────────────── */

export function emailF(o: { name?: string | null; company: string; week: number; launch: Date | null; signer: string }): Email {
  return {
    subject: `${o.company}: week ${o.week} update`,
    text:
      `Hi ${first(o.name)},\n\n` +
      `Here's your update for week ${o.week}.\n\n` +
      `Completed this week:\n• \n\n` +
      `Planned for next week:\n• \n\n` +
      `Needed from you:\n• Nothing this week\n\n` +
      (o.launch ? `We're still on track to launch on ${fmtDate(o.launch)}.` : '') +
      sign(o.signer),
  };
}

/* ── G: final invoice ────────────────────────────────────────────────────── */

export function emailG(o: { name?: string | null; company: string; amount: number; changeOrders?: string | null; signer: string }): Email {
  return {
    subject: `${o.company} is ready to launch`,
    text:
      `Hi ${first(o.name)},\n\n` +
      `Thanks for approving the site. The final invoice for ${usd.format(o.amount)} will arrive shortly in a separate email` +
      (o.changeOrders ? `. It includes the additions we agreed on during the project: ${o.changeOrders}.` : '.') +
      `\n\nOnce it's paid, we'll connect your domain and put the site live, usually on the same day. If you have a day or time in mind for launch, just let me know.` +
      sign(o.signer),
  };
}

/* ── H: handover ─────────────────────────────────────────────────────────── */

export function emailH(o: {
  name?: string | null;
  domain: string;
  analyticsLink?: string | null;
  repoLink?: string | null;
  hostingLink?: string | null;
  searchConsoleLink?: string | null;
  /** A guide to updating their content, if there is one to link. Nothing is attached. */
  guideLink?: string | null;
  until: Date;
  signer: string;
}): Email {
  const line = (label: string, link?: string | null) => `${label}${link ? `: ${link}` : ''}`;
  return {
    subject: `${o.domain} is live`,
    text:
      `Hi ${first(o.name)},\n\n` +
      `${o.domain} is live! Here are your links and access details:\n\n` +
      bullets([
        line('The website, secured and with visitor analytics set up', o.analyticsLink),
        line('The source code, shared with your email address', o.repoLink),
        line('The hosting account, shared with your email address', o.hostingLink),
        line('Google Search Console, with your site submitted to Google', o.searchConsoleLink),
        ...(o.guideLink ? [line('A short guide to updating your content', o.guideLink)] : []),
      ]) +
      `\n\nIf you spot anything we missed before ${fmtDate(o.until)}, reply here and we'll fix it at no charge.\n\n` +
      `Thanks for trusting us with your site.` +
      sign(o.signer),
  };
}

/* ── I: day 30 (drafted) ─────────────────────────────────────────────────── */

export function emailI(o: { name?: string | null; domain: string; days?: number; monthly?: number | null; signer: string }): Email {
  // The fix period is 30 days, or 14 on a Starter Site: say which.
  const span = !o.days || o.days >= 28 ? 'a month' : o.days === 14 ? 'two weeks' : `${o.days} days`;
  return {
    subject: span === 'a month' ? 'One month in' : `${span[0].toUpperCase()}${span.slice(1)} in`,
    text:
      `Hi ${first(o.name)},\n\n` +
      `It's been ${span} since ${o.domain} went live. [One real observation from analytics or Search Console.]\n\n` +
      `The included fix period ends today. If you'd like us to keep looking after the site, we offer content updates, monitoring, and a quarterly search review for ${o.monthly ? `${usd.format(o.monthly)} a month` : 'plans starting at $300 a month'}. You can cancel any time. Reply here if you'd like to set it up.\n\n` +
      `If you've been happy with our work, I'd be grateful for either of these:\n` +
      bullets(['A sentence or two we could quote on our website', 'An introduction to anyone you know who needs a website']) +
      `\n\nThank you again for trusting us with this project.` +
      sign(o.signer),
  };
}

/* ── J: retainer confirmed ───────────────────────────────────────────────── */

export function emailJ(o: { name?: string | null; domain?: string | null; monthly: number; startAt: Date; signer: string }): Email {
  return {
    subject: 'Your retainer is set up',
    text:
      `Hi ${first(o.name)},\n\n` +
      `You're all set. We'll look after ${o.domain || 'your site'} starting ${fmtDate(o.startAt)}. Here's what's included:\n\n` +
      bullets([
        `${usd.format(o.monthly)} a month, invoiced by email on the ${ordinal(o.startAt.getDate())} of each month, due in 7 days`,
        'Content and image updates whenever you need them',
        'Monitoring, plus security and software updates',
        'A quarterly search review with recommendations',
        'Cancel any time by replying to this email; the retainer ends at the close of the month already paid',
      ]) +
      `\n\nWhenever you need something changed, just reply to this email.` +
      sign(o.signer),
  };
}

export function emailJEnd(o: { name?: string | null; until: Date; signer: string }): Email {
  return {
    subject: 'Re: Your retainer is set up',
    text:
      `Hi ${first(o.name)},\n\n` +
      `Your retainer is cancelled. We'll keep looking after the site until ${fmtDate(o.until)}, the end of the month you've already paid for. You won't receive another invoice.\n\n` +
      `Thank you for letting us look after your site. If you need anything in the future, we're always happy to help.` +
      sign(o.signer),
  };
}

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
