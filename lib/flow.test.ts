/*
 * The timing rules the daily job and the studio both read. If one of these
 * changes on purpose, the job changes with it; if by accident, it shows here.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addBusinessDays, dueToday, isSkipped, phaseOf, todayItems, upcoming, type FlowLead, type FlowEvent, type TodayLead } from './flow';

// Local-time dates so weekday maths matches the job's.
const d = (y: number, m: number, day: number, h = 9) => new Date(y, m - 1, day, h);
const MON = d(2026, 12, 7);

const lead = (patch: Partial<FlowLead> = {}): FlowLead => ({
  stage: 'new',
  createdAt: d(2026, 12, 1),
  closedAt: null,
  questionnaireAt: null,
  questionnaireToken: null,
  kickoffAt: null,
  handoverAt: null,
  quote: null,
  ...patch,
});
const ev = (kind: string, at: Date): FlowEvent => ({ kind, at });
const kinds = (xs: { kind: string }[]) => xs.map((x) => x.kind);

test('phaseOf groups every stage into six phases', () => {
  assert.equal(phaseOf('new'), 'inquiry');
  assert.equal(phaseOf('call_booked'), 'call');
  assert.equal(phaseOf('recap_sent'), 'quote');
  assert.equal(phaseOf('proposal_sent'), 'proposal');
  for (const s of ['signed', 'kickoff', 'building', 'review'] as const) assert.equal(phaseOf(s), 'build');
  assert.equal(phaseOf('launched'), 'live');
  assert.equal(phaseOf('closed_won'), 'live');
  assert.equal(phaseOf('closed_lost'), 'lost');
});

test('addBusinessDays skips weekends', () => {
  const fri = d(2026, 12, 11);
  assert.equal(addBusinessDays(fri, 1).getDate(), 14); // Mon
  assert.equal(addBusinessDays(fri, 3).getDate(), 16); // Wed
});

test('A2 is timed from Email A, not from the inquiry', () => {
  const sentA = d(2026, 12, 4); // a Friday, days after the lead came in
  const u = upcoming(lead(), [ev('email:A', sentA)], null, MON);
  assert.deepEqual(kinds(u), ['A2']);
  assert.equal(u[0].at.getDate(), 9); // Fri + 3 business days = Wed
  assert.equal(dueToday(u, MON), null);
  assert.equal(dueToday(u, d(2026, 12, 9, 10))?.kind, 'A2');
});

test('after A2, the lead closes as lost a week later; nothing before A', () => {
  assert.deepEqual(upcoming(lead(), [], null, MON), []);
  const u = upcoming(lead(), [ev('email:A', d(2026, 11, 25)), ev('email:A2', d(2026, 11, 30))], null, MON);
  assert.deepEqual(kinds(u), ['closeLost']);
  assert.equal(u[0].at.getDate(), 7);
  assert.equal(u[0].does, 'change');
});

test('questionnaire nudge: five business days after B, only while it is missing', () => {
  const l = lead({ stage: 'recap_sent', questionnaireToken: 't' });
  const evs = [ev('email:B', d(2026, 12, 1))]; // Tue
  const u = upcoming(l, evs, null, MON);
  assert.deepEqual(kinds(u), ['Qnudge']);
  assert.equal(u[0].at.getDate(), 8);
  assert.deepEqual(upcoming({ ...l, questionnaireAt: MON }, evs, null, MON), []);
  assert.deepEqual(upcoming(l, [...evs, ev('email:Qnudge', MON)], null, MON), []);
});

test('proposal: C5, C12 and expiry, one a run, latest wins', () => {
  const l = lead({ stage: 'proposal_sent' });
  const sentAt = d(2026, 11, 20);
  const p = { sentAt, expiresAt: d(2026, 12, 4), status: 'sent' };
  const u = upcoming(l, [], p, d(2026, 11, 21));
  assert.deepEqual(kinds(u), ['C5', 'C12', 'expire']);
  assert.equal(dueToday(u, d(2026, 11, 26))?.kind, 'C5');
  assert.equal(dueToday(u, d(2026, 12, 2))?.kind, 'C12');
  assert.equal(dueToday(u, d(2026, 12, 5))?.kind, 'expire');
  // Once C12 has gone, C5 is never sent late.
  assert.deepEqual(kinds(upcoming(l, [ev('email:C12', d(2026, 12, 2))], p, MON)), ['expire']);
  // A signed proposal has nothing pending.
  assert.deepEqual(upcoming(l, [], { ...p, status: 'signed' }, MON), []);
});

test('Friday update is drafted for the week of the build, once', () => {
  const l = lead({ stage: 'building', kickoffAt: d(2026, 11, 30) });
  const u = upcoming(l, [], null, MON);
  assert.equal(u[0].kind, 'F');
  assert.equal(u[0].at.getDate(), 11);
  assert.equal(u[0].week, 2);
  assert.equal(u[0].skippable, false);
  assert.deepEqual(upcoming(l, [ev('draft:F:2', MON)], null, MON), []);
});

test('fix-period email follows the package warranty', () => {
  const handoverAt = d(2026, 12, 1);
  const starter = upcoming(lead({ stage: 'launched', handoverAt, quote: { kind: 'starter' } }), [], null, MON);
  assert.equal(starter[0].at.getDate(), 15);
  const other = upcoming(lead({ stage: 'launched', handoverAt, quote: { kind: 'website' } as FlowLead['quote'] }), [], null, MON);
  assert.equal(other[0].at.getDate(), 31);
});

test('skip and unskip: the newest one wins, and the job passes over a skip', () => {
  const evs = [ev('email:A', d(2026, 12, 1)), ev('skip:A2', d(2026, 12, 2))];
  assert.equal(isSkipped(evs, 'A2'), true);
  const u = upcoming(lead(), evs, null, MON);
  assert.equal(u[0].skipped, true);
  assert.equal(dueToday(u, d(2026, 12, 20)), null);
  assert.equal(isSkipped([...evs, ev('unskip:A2', d(2026, 12, 3))], 'A2'), false);
});

test('closed leads have nothing upcoming', () => {
  assert.deepEqual(upcoming(lead({ closedAt: MON }), [ev('email:A', d(2026, 11, 1))], null, MON), []);
});

const today = (patch: Partial<TodayLead>): TodayLead => ({
  ...lead(),
  id: 'l1',
  name: 'Ada',
  company: 'Ada Palm',
  email: 'ada@example.com',
  test: false,
  nextAction: null,
  nextActionAt: null,
  callAt: null,
  hasQuote: false,
  ...patch,
});

test('Today: urgent first, one row a lead, calm rows offer Skip', () => {
  const rows = [
    // Automatic A2 tomorrow morning: calm, skippable.
    { lead: today({ id: 'a' }), events: [ev('email:A', d(2026, 12, 3))], proposal: null },
    // Call happened: write the recap.
    { lead: today({ id: 'b', stage: 'call_booked', callAt: d(2026, 12, 7, 8) }), events: [], proposal: null },
    // Questionnaire back, no quote yet.
    { lead: today({ id: 'c', stage: 'recap_sent', questionnaireAt: d(2026, 12, 6) }), events: [], proposal: null },
    // Test leads never show.
    { lead: today({ id: 'd', test: true, stage: 'call_booked', callAt: d(2026, 12, 1) }), events: [], proposal: null },
  ];
  const items = todayItems(rows, d(2026, 12, 7, 10));
  // Urgent rows oldest first: the questionnaire came back before the call ended.
  assert.deepEqual(items.map((i) => i.leadId), ['c', 'b', 'a']);
  assert.equal(items[0].action.tab, 'quote');
  assert.equal(items[2].tone, 'calm');
  assert.equal(items[2].skip, 'A2');
});

test('Today: a viewed, unsigned proposal after three days is worth a call', () => {
  const p = { sentAt: d(2026, 12, 2), expiresAt: d(2026, 12, 16), status: 'sent', viewedAt: d(2026, 12, 3) };
  const items = todayItems([{ lead: today({ stage: 'proposal_sent' }), events: [ev('email:C', d(2026, 12, 2))], proposal: p }], MON);
  assert.equal(items.length, 1);
  assert.equal(items[0].tone, 'urgent');
  assert.match(items[0].why, /5 days/);
});
