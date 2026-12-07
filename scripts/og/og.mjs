/*
 * The share cards in public/og (1200 x 630), made from the site itself.
 *
 * Each card is a page of the running site with everything hidden except what
 * the card shows: the lockup, a label, the headline, and for the work cards
 * the tray with one spine open and its scene finished. So the cards always
 * show the work as it really looks, and redoing them is one command:
 *
 *   npm run dev                      (or any running copy of the site)
 *   node scripts/og/og.mjs           (BASE=http://localhost:3000 by default)
 *   node scripts/og/og.mjs semli     (just one)
 *
 * Needs Google Chrome (CHROME= to point at another build). Renders at twice
 * the size and scales down with sharp, so type and photos stay crisp.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const BASE = process.env.BASE ?? 'http://localhost:3000';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = new URL('../../public/og/', import.meta.url).pathname;
const W = 1200;
const H = 630;
/**
 * Laid out half as large again and shot at 4/3 pixel density (so still 2400 x
 * 1260): the tray then stands at the height it is designed for, with its
 * scenes at their proper scale, rather than squeezed into a small card.
 */
const K = 1.5;
const px = (n) => `${n * K}px`;

/** Semli's Today tells the time: the card shows it at 9:41 on a Monday morning, like their screenshots. */
const SEMLI_MORNING = new Date(2026, 9, 19, 9, 41).getTime();

const CARDS = {
  home: {
    page: '/work',
    tone: 'light',
    label: 'ocelabs.xyz',
    lines: ['Websites with a look', 'and feel of their own.'],
    open: 'AxDflicks',
    wait: 6500,
  },
  work: {
    page: '/work',
    tone: 'dark',
    label: 'Work',
    lines: ['Every project gets', 'its own look and feel.'],
    open: 'Ada Palm',
    wait: 7000,
  },
  semli: {
    page: '/work',
    tone: 'dark',
    label: 'Case study',
    lines: ['Semli. Classes, shifts and', 'deadlines in one planner.'],
    open: 'Semli',
    wait: 4000,
    now: SEMLI_MORNING,
  },
  starter: {
    page: '/starter',
    tone: 'light',
    label: 'Starter',
    lines: ['A website made', 'for your restaurant,', 'shop or salon.'],
    big: true,
    note: 'Launch in 2 to 3 weeks.',
  },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function chrome() {
  const dir = mkdtempSync(join(tmpdir(), 'og-'));
  const port = 9300 + Math.floor(Math.random() * 400);
  const proc = spawn(CHROME, [
    '--headless=new',
    '--hide-scrollbars',
    '--force-color-profile=srgb',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${dir}`,
    'about:blank',
  ]);
  let targets = [];
  for (let i = 0; i < 60 && !targets.some((t) => t.type === 'page'); i++) {
    await sleep(200);
    targets = await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(1000) })
      .then((r) => r.json())
      .catch(() => []);
  }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const waiting = new Map();
  const events = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && waiting.has(d.id)) waiting.get(d.id)(d);
    if (d.method && events.has(d.method)) events.get(d.method)();
  };
  const once = (method) => new Promise((r) => events.set(method, r));
  const cmd = (method, params = {}) =>
    new Promise((res, rej) => {
      const n = ++id;
      const late = setTimeout(() => rej(new Error(`${method}: no answer from Chrome`)), 30_000);
      waiting.set(n, (d) => {
        clearTimeout(late);
        if (d.error) rej(new Error(`${method}: ${d.error.message}`));
        else res(d.result);
      });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  // Anything in the page that never settles (a lazy image, a font) gives up after a few seconds rather than hanging.
  const ev = async (expression) => {
    const r = await cmd('Runtime.evaluate', {
      expression: `Promise.race([(async () => ${expression})(), new Promise((r) => setTimeout(r, 6000))])`,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'evaluate failed');
    return r.result.value;
  };
  const close = async () => {
    const gone = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([gone, sleep(3000)]);
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    } catch {
      // Chrome's leftovers in the temp folder; the system clears it.
    }
  };
  return { cmd, ev, once, close };
}

/** The card, laid over the page. Only the shelf of the page itself stays visible, moved into the card. */
function css(card) {
  const dark = card.tone === 'dark';
  const top = card.open ? 214 : 0;
  return `
    html, body { overflow: hidden !important; }
    body * { visibility: hidden !important; }
    nextjs-portal { display: none !important; }
    #og, #og * { visibility: visible !important; }
    #og {
      position: fixed; inset: 0; z-index: 1; /* under main (z-index 2), where the shelf lives */
      padding: ${px(40)} ${px(48)};
      background: ${dark ? '#161514' : '#efede8'};
      color: ${dark ? '#efede8' : '#161514'};
      font-family: var(--font-sans), sans-serif;
    }
    #og header { display: flex; justify-content: space-between; align-items: center; height: ${px(26)}; }
    #og header img { height: ${px(24)}; width: auto; }
    #og header span {
      font: 400 ${px(13)}/1 var(--mono); letter-spacing: 0.06em; text-transform: uppercase;
      color: ${dark ? 'rgba(239,237,232,0.6)' : '#6b6760'};
    }
    #og h1 {
      margin: ${px(card.big ? 120 : 30)} 0 0;
      font-weight: 400;
      font-size: ${px(card.big ? 92 : 58)};
      line-height: ${card.big ? 0.9 : 0.98};
      letter-spacing: -0.055em;
    }
    #og h1 span { display: block; }
    #og p {
      position: absolute; right: ${px(48)}; bottom: ${px(44)}; margin: 0;
      font: 400 ${px(17)}/1.3 var(--font-sans), sans-serif; color: #6b6760;
    }
    ${
      card.open
        ? `
    .s-shelf, .s-shelf * { visibility: visible !important; }
    .s-shelf {
      position: fixed !important; z-index: 10;
      left: ${px(48)}; right: ${px(48)}; top: ${px(top)}; bottom: ${px(40)};
      height: auto !important; min-height: 0 !important; margin: 0 !important;
      border: 0 !important; border-radius: ${px(10)}; overflow: hidden;
    }
    .s-shelf .s-cursor, .s-badge { display: none !important; }`
        : ''
    }
  `;
}

function html(card) {
  const lockup = `${BASE}/brand/oce-lockup-${card.tone === 'dark' ? 'white' : 'black'}.png`;
  return `
    <header><img src="${lockup}" alt=""><span>${card.label}</span></header>
    <h1>${card.lines.map((l) => `<span>${l}</span>`).join('')}</h1>
    ${card.note ? `<p>${card.note}</p>` : ''}
  `;
}

async function render(name, card, onStart) {
  const { cmd, ev, once, close } = await chrome();
  onStart(close);
  try {
    await cmd('Runtime.enable');
    await cmd('Page.enable');
    await cmd('Emulation.setDeviceMetricsOverride', {
      width: W * K,
      height: H * K,
      deviceScaleFactor: 2 / K,
      mobile: false,
    });
    if (card.now) {
      await cmd('Page.addScriptToEvaluateOnNewDocument', {
        source: `(() => {
          const Real = Date, off = ${card.now} - Real.now();
          class Fixed extends Real {
            constructor(...a) { super(...(a.length ? a : [Real.now() + off])); }
            static now() { return Real.now() + off; }
          }
          globalThis.Date = Fixed;
        })();`,
      });
    }
    const loaded = once('Page.loadEventFired');
    await cmd('Page.navigate', { url: BASE + card.page });
    await Promise.race([loaded, sleep(15000)]);
    await ev(`document.fonts.ready.then(() => true)`);
    // Brought on screen first, as a visitor would, so its lazy pictures load.
    if (card.open) await ev(`document.querySelector('.s-shelf').scrollIntoView({ block: 'center' })`);
    await sleep(1500);

    await ev(`(() => {
      const style = document.createElement('style');
      style.textContent = ${JSON.stringify(css(card))};
      document.head.append(style);
      const og = document.createElement('div');
      og.id = 'og';
      og.innerHTML = ${JSON.stringify(html(card))};
      document.body.append(og);
      return true;
    })()`);

    if (card.open) {
      // Opened as a tap would open it; the scene plays once it is on screen, then rests on its last frame.
      await ev(`(() => {
        const spine = [...document.querySelectorAll('.s-spine')].find((s) => s.querySelector('.t')?.textContent === ${JSON.stringify(card.open)});
        if (!spine) throw new Error('no spine named ${card.open}');
        spine.querySelector('button').click();
        // Lazy pictures don't always notice the move into the card; ask for them outright.
        for (const img of spine.querySelectorAll('img[loading="lazy"]')) {
          const set = img.srcset;
          img.loading = 'eager';
          img.srcset = '';
          img.srcset = set;
        }
        return true;
      })()`);
      await sleep(card.wait);
    }
    await ev(
      `Promise.all([...document.querySelectorAll('#og img, .s-spine[data-open="true"] img')].map((i) => i.decode().catch(() => {})))`,
    );
    await sleep(300);
    // The dev server's image optimiser can stall on a size it hasn't made yet: anything still missing
    // is swapped for its original file, which is what the optimiser would have resized anyway.
    const missing = await ev(`(async () => {
      const late = [...document.querySelectorAll('.s-spine[data-open="true"] img')].filter((i) => !i.naturalWidth);
      for (const img of late) {
        const original = new URL(img.currentSrc || img.src).searchParams.get('url');
        if (!original) continue;
        img.srcset = '';
        img.src = original;
      }
      await Promise.all(late.map((i) => i.decode().catch(() => {})));
      return late.filter((i) => !i.naturalWidth).map((i) => i.src);
    })()`);
    if (missing?.length) console.warn(`${name}: pictures that did not load:`, missing);

    const shot = await cmd('Page.captureScreenshot', { format: 'png' });
    const file = join(OUT, `${name}.jpg`);
    await sharp(Buffer.from(shot.data, 'base64'))
      .resize(W, H, { kernel: 'lanczos3' })
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(file);
    console.log('wrote', file);
  } finally {
    await close();
  }
}

const only = process.argv.slice(2);
// A card that cannot render (the site not running, say) stops the run instead of leaving it waiting.
let current = () => {};
const guard = setTimeout(() => {
  console.error('gave up: a card took over 90 seconds');
  current();
  process.exit(1);
}, 90_000);
for (const [name, card] of Object.entries(CARDS)) {
  if (only.length && !only.includes(name)) continue;
  await render(name, card, (close) => (current = close));
  guard.refresh();
}
clearTimeout(guard);
