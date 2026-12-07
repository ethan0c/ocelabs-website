'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

/*
 * Semli's Today screen, telling the visitor's own time: the clock, the date,
 * the countdown and the now line on the day bar are drawn live over the
 * screenshot, which has those parts erased (public/work/semli/app-today-sky.png).
 * The rules are the app's own (packages/core/src/today.ts in the Semli repo):
 * count down to the end of what is on now, else to the next thing today, else
 * to tomorrow's first; '45m', '2h 05m'.
 *
 * Laid out in the screenshot's points (it is 440pt wide), so it stays in
 * register with the picture at any size.
 */

type Item = {
  title: string;
  where: string;
  start: number;
  end: number;
  work?: boolean;
};

/** The student's day from the screenshot, in minutes after midnight. The same every day. */
const DAY: Item[] = [
  {
    title: 'Stats lecture',
    where: 'STAT 200 · Coursework',
    start: 540,
    end: 615,
  },
  {
    title: 'Bio lecture',
    where: 'BIOL 110 · Coursework',
    start: 630,
    end: 680,
  },
  {
    title: 'Composition seminar',
    where: 'ENGL 102 · Coursework',
    start: 810,
    end: 885,
  },
  {
    title: 'Café shift',
    where: 'Campus Café · Work',
    start: 960,
    end: 1320,
    work: true,
  },
  {
    title: 'Study group',
    where: 'BIOL 110 · Coursework',
    start: 1140,
    end: 1200,
  },
];
/** The two that overlap, which the bar marks in red until they are over. */
const OVERLAP = { start: 1140, end: 1200 };
/** The bar runs 8 am to 11 pm, as its labels in the picture say. */
const FROM = 480;
const TO = 1380;

const INK = '#222320';
const ENDED = '#82837B';
const SLATE = '#2F6E8F';
const PLUM = '#76658F';
const CONFLICT = '#9F431F';

const hm = (mins: number) => {
  const m = Math.max(0, Math.round(mins));
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
};
const clock = (mins: number) => `${Math.floor(mins / 60) % 12 || 12}:${String(mins % 60).padStart(2, '0')}`;
const time = (mins: number) => `${clock(mins)} ${mins % 1440 < 720 ? 'am' : 'pm'}`;
const x = (mins: number) => `${((Math.min(TO, Math.max(FROM, mins)) - FROM) / (TO - FROM)) * 100}%`;

function hero(m: number) {
  const on = DAY.filter((it) => it.start <= m && it.end > m).sort((a, b) => a.end - b.end)[0];
  if (on)
    return {
      big: hm(on.end - m),
      text: `until ${on.title} ends`,
      sub: `${time(on.end)} · ${on.where}`,
    };
  const next = DAY.filter((it) => it.start > m).sort((a, b) => a.start - b.start)[0];
  if (next)
    return {
      big: hm(next.start - m),
      text: `until ${next.title}`,
      sub: `${time(next.start)} · ${next.where}`,
    };
  const first = DAY[0];
  return {
    big: hm(first.start + 1440 - m),
    text: `until ${first.title}`,
    sub: `${time(first.start)} · ${first.where}`,
  };
}

/** What the screenshot shows, for the server and until the visitor's clock is known. */
const SHOT = { date: 'Monday, Oct 19', m: 581 };

export default function SemliToday() {
  const [now, setNow] = useState(SHOT);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const d = new Date();
      setNow({
        date: d.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        }),
        m: d.getHours() * 60 + d.getMinutes(),
      });
      timer = setTimeout(tick, 60_000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
    };
    tick();
    return () => clearTimeout(timer);
  }, []);

  const { m } = now;
  const h = hero(m);
  return (
    <div className="sc-today" aria-hidden="true">
      <Image
        src="/work/semli/app-today-sky.png"
        alt=""
        width={660}
        height={1434}
        sizes="(max-width: 800px) 36vw, 14vw"
      />
      <span className="sc-today-clock">{clock(m)}</span>
      <p className="sc-today-date">{now.date}</p>
      <p className="sc-today-big">
        {h.big}
        <svg viewBox="0 0 8 14" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1.5 1.5 7 7l-5.5 5.5" />
        </svg>
      </p>
      <p className="sc-today-line">{h.text}</p>
      <p className="sc-today-sub">{h.sub}</p>
      <div className="sc-today-bar">
        {DAY.map((it) => (
          <i
            key={it.title}
            style={{
              left: x(it.start),
              width: `calc(${x(it.end)} - ${x(it.start)})`,
              background: it.end <= m ? ENDED : it.work ? PLUM : SLATE,
            }}
          />
        ))}
        {OVERLAP.end > m && (
          <i
            style={{
              left: x(OVERLAP.start),
              width: `calc(${x(OVERLAP.end)} - ${x(OVERLAP.start)})`,
              background: CONFLICT,
            }}
          />
        )}
        {m >= FROM && m <= TO && <b style={{ left: x(m) }} />}
      </div>
    </div>
  );
}
