/*
 * Dates the way we'd say them: "today", "tomorrow", "Tue", "Dec 14". Pure,
 * so server and client pages agree.
 */

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const short = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

const startOfDay = (d: Date) => {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
};

export function relDay(d: Date, now: Date): string {
  const days = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86400_000);
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days === -1) return 'yesterday';
  if (days > 1 && days < 7) return weekday.format(d);
  return short.format(d);
}

/** With the time when it's within a day either side, where the hour matters. */
export function relWhen(d: Date, now: Date): string {
  const day = relDay(d, now);
  return Math.abs(d.getTime() - now.getTime()) < 36 * 3600_000 ? `${day} ${time.format(d)}` : day;
}

/** "3 days ago", "in 2 days", for ages. */
export function ago(d: Date, now: Date): string {
  const days = Math.floor((now.getTime() - d.getTime()) / 86400_000);
  if (days <= 0) return 'today';
  if (days === 1) return '1 day';
  if (days < 60) return `${days} days`;
  return `${Math.round(days / 30)} months`;
}
