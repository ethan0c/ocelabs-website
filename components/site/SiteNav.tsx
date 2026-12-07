"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Logo from "@/components/Logo";
import { scrollTo } from "@/components/SmoothScroll";
import { LOCKUP_WIDTH, LOGO_SIZE, MARK_PATH } from "@/lib/logo";
import { isTool } from "@/lib/surface";
import MarkBands from "./MarkBands";
import ProfileButton from "@/components/ProfileButton";

/** The logo's height, in px. */
const LOGO = 22;
/** How long after a click on the logo a second one counts as a double tap, in ms. The first click never waits for it. */
const DOUBLE = 350;
/** Wide enough for the full rail of spines, and a phone: the same widths as in site.css. */
const WIDE = "(min-width: 1100px)";
const PHONE = "(max-width: 800px)";
/** The least time between the rail folding and unfolding, so it never flickers, in ms. */
const SETTLE = 450;
/** The page turn: the spine opening over the screen, and pulling back off the new page, in ms. */
const OPEN_MS = 560;
const CLOSE_MS = 640;
const TURN_EASE = "cubic-bezier(0.65, 0, 0.25, 1)";

// three.js and the icon's 3D view load only when someone asks for them.
const load3D = () => import("./Logo3D");
const Logo3D = dynamic(load3D, { ssr: false });

type Spine = { href: string; label: string; no: string; c: string; t: string };

/** The pages, as spines: each its own colour, like the work tray's folders. */
const spines: Spine[] = [
  { href: "/work", label: "Work", no: "01", c: "#0c0d10", t: "#f3f4f6" },
  { href: "/#studio", label: "Studio", no: "02", c: "#24262c", t: "#f3f4f6" },
  { href: "/starter", label: "Starter", no: "03", c: "#dcdee3", t: "#0c0d10" },
  {
    href: "/contact",
    label: "Start a project",
    no: "04",
    c: "#2a3dff",
    t: "#ffffff",
  },
];

/** A page turn in progress: the spine it started from, and where that sat on screen. */
type Turn = Spine & {
  from: DOMRect;
  /** Which way the cover pulls back off the new page. */
  exit: "right" | "down" | "up";
  /** Home: the ink of the intro, with the mark drawing in. */
  mark?: boolean;
};

/** Home, as a page turn: the intro's ink. */
const HOME: Spine = { href: "/", label: "", no: "", c: "#0c0d10", t: "#f3f4f6" };

/**
 * Where a link goes, as a spine: a page with a colour of its own, or home.
 * Other pages (a case study, the terms) have no spine and no page turn.
 */
const spineFor = (url: URL): Spine | null =>
  spines.find((s) => s.href === url.pathname + url.hash) ??
  (url.pathname === "/"
    ? HOME
    : (spines.find((s) => s.href === url.pathname) ?? null));

const EXIT = {
  right: "inset(0px 0px 0px 100%)",
  down: "inset(100% 0px 0px 0px)",
  up: "inset(0px 0px 100% 0px)",
};

const plainClick = (e: React.MouseEvent) =>
  !e.defaultPrevented &&
  e.button === 0 &&
  !e.metaKey &&
  !e.ctrlKey &&
  !e.shiftKey &&
  !e.altKey;

/**
 * The nav is two things: the name, top left, and the pages as a rail of
 * spines standing down the right edge of the screen. The rail is the same
 * object as the work tray, so the site's navigation and its portfolio read
 * as one system.
 *
 * One rule decides the rail, the same one as the name's: at the top of a
 * page, the name in full and the full rail; once you scroll down, the mark
 * and a single Menu spine, which stays until you are back at the top.
 * Nothing that passes under it changes it. A page that opens on the work
 * tray (Work), or whose first screen shows more than its opening (a form
 * on Contact, the footer of a short page), is the Menu spine throughout:
 * only the opening keeps room for the full rail, so the rail never stands
 * over anything else.
 * Narrower laptops, and the studio's tools and the documents clients open,
 * are the Menu spine throughout too. On a phone the spines lie down along
 * the bottom as a strip, out of the way while scrolling down and back on
 * the way up.
 *
 * Going to a page is a page turn: the spine opens out over the whole screen
 * in its colour with the page's name, the new page loads underneath (the
 * rail settles into its new state there, unseen), and the colour pulls back
 * the way it came, into the rail, or down into the strip on a phone. A
 * spine for the page you're already on just scrolls there.
 *
 * The name shows in full at the top of every page. Once the rail folds,
 * the name goes and the mark takes the top of the Menu spine, so below the
 * top the brand and the nav are one object and nothing sits over the page.
 * On a phone, with no spine, the name instead goes while reading and comes
 * back on scrolling up, as the mark alone on a small plate of paper. A click on it goes home; a double tap (or double
 * click) opens the icon in 3D (Logo3D) instead, so a single click waits a
 * moment to see whether a second is coming. Keyboard and new-tab clicks go
 * straight through as ordinary links.
 *
 * Scroll state goes straight onto the element: a scroll handler that set
 * React state would re-render the nav on every frame of a scroll.
 */
export default function SiteNav() {
  const pathname = usePathname();
  const router = useRouter();
  const tool = isTool(pathname);
  const ref = useRef<HTMLElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const [mark3D, setMark3D] = useState(false);
  const first = useRef(0);
  // Wide: room for the full rail. Phone: the strip. Fold: the tray or footer is on screen.
  // It starts as the Menu spine, so on a wide screen the rail slides out once the page is up.
  const [wide, setWide] = useState(false);
  const [phone, setPhone] = useState(false);
  // Fold: scrolled down from the top. Pinned: the first screen shows more than the page's opening, so it is the Menu spine throughout.
  const [fold, setFold] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [turn, setTurn] = useState<Turn | null>(null);

  // Down to the Menu spine; the spines then come out only when it is opened.
  const collapsed = !phone && (!wide || tool || pinned || fold);

  // Open for the page it was opened on: a new page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname && collapsed;
  const setOpen = (on: boolean) => setOpenOn(on ? pathname : null);

  // For the scroll handler, which outlives renders.
  const live = useRef({
    fold: false,
    foldAt: -Infinity,
    open: false,
    turning: false,
  });
  useEffect(() => {
    live.current.open = open;
    live.current.turning = turn !== null;
  }, [open, turn]);

  /* ── Folding ───────────────────────────────────────────────── */

  const settle = useRef(0);
  const measure = useCallback((now = false) => {
    const run = (force: boolean) => {
      const s = live.current;
      if (s.open || (s.turning && !force)) return;
      window.clearTimeout(settle.current);
      const vh = window.innerHeight;
      const y = window.scrollY;
      // Folds once you're a fifth of a screen down; unfolds once you're back
      // within a twelfth of the top. The gap between the two, and SETTLE
      // between changes, keep it from flipping at the edge.
      const down = s.fold ? y > vh * 0.08 : y > vh * 0.2;
      if (down === s.fold) return;
      const wait = force ? 0 : SETTLE - (performance.now() - s.foldAt);
      if (wait > 0) {
        settle.current = window.setTimeout(() => run(false), wait);
        return;
      }
      s.fold = down;
      s.foldAt = performance.now();
      setFold(down);
    };
    run(now);
  }, []);

  // Whether this page opens on the tray, or is short enough that its footer
  // is on the first screen: then the full rail would stand beside either.
  const pin = useCallback(() => {
    const vh = window.innerHeight;
    const y = window.scrollY;
    let p = false;
    // The opening (main's first child) is all that keeps room for the full rail.
    for (const el of document.querySelectorAll(
      ".s-shelf, .s-footer, main > :nth-child(2)",
    )) {
      if (el.getBoundingClientRect().top + y < vh) p = true;
    }
    setPinned(p);
  }, []);

  useEffect(() => {
    const w = window.matchMedia(WIDE);
    const p = window.matchMedia(PHONE);
    const sync = () => {
      setWide(w.matches);
      setPhone(p.matches);
    };
    sync();
    w.addEventListener("change", sync);
    p.addEventListener("change", sync);
    return () => {
      w.removeEventListener("change", sync);
      p.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    let last = window.scrollY;
    let queued = false;

    const update = () => {
      queued = false;
      const y = window.scrollY;
      const top = y < 12;
      // A few pixels of slack, so a trackpad's jitter doesn't flip it.
      if (top || y < last - 4) nav.dataset.hidden = "false";
      else if (y > last + 4) nav.dataset.hidden = "true";
      nav.dataset.top = String(top);
      const footer = document.querySelector(".s-footer");
      const h = plate.current
        ? plate.current.offsetTop + plate.current.offsetHeight / 2
        : 40;
      nav.dataset.dark = String(
        Boolean(footer && footer.getBoundingClientRect().top <= h),
      );
      last = y;
      measure();
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    // Keyboard users get it back the moment focus lands in it.
    const onFocus = () => {
      nav.dataset.hidden = "false";
    };
    // Pages grow as their pictures load, which can move the footer off the first screen.
    const grow = new ResizeObserver(() => pin());
    grow.observe(document.body);

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    nav.addEventListener("focusin", onFocus);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      nav.removeEventListener("focusin", onFocus);
      grow.disconnect();
      window.clearTimeout(settle.current);
    };
  }, [measure, pin]);

  // A new page: measured at once, without waiting out SETTLE.
  useEffect(() => {
    const nav = ref.current;
    if (nav) {
      nav.dataset.hidden = "false";
      nav.dataset.top = String(window.scrollY < 12);
    }
    const id = requestAnimationFrame(() => {
      pin();
      measure(true);
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, measure, pin]);

  /* ── The page turn ─────────────────────────────────────────── */

  /** Opens a page turn: the page's colour grows out of what was clicked. */
  const begin = useCallback(
    (s: Spine, from: DOMRect, exit: Turn["exit"]) => {
      router.prefetch(s.href);
      setOpenOn(null);
      setTurn({ ...s, from, exit, mark: s === HOME });
    },
    [router],
  );

  const goTo = (s: Spine) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!plainClick(e) || turn) return;
    const url = new URL(s.href, window.location.href);
    // Already here: just go to it on the page.
    if (url.pathname === pathname) {
      e.preventDefault();
      setOpen(false);
      scrollTo(url.hash || 0);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      return;
    }
    e.preventDefault();
    begin(s, e.currentTarget.getBoundingClientRect(), phone ? "down" : "right");
  };

  // Every other link to one of those pages (the footer, a call to action,
  // "Take a look at Starter") turns the same way: the colour is the page's,
  // not the button's. It grows out of the link and pulls back towards the
  // nearer edge; home is always the intro's ink, lifting off upward. Caught
  // on the way down, before the link's own navigation, which then stands aside.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (turn || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.closest(".s-nav")) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download"))
        return;
      const url = new URL(a.href);
      if (url.origin !== window.location.origin) return;
      const s = spineFor(url);
      // Not a spine's page, or already on it: the link does what it does.
      if (!s || url.pathname === window.location.pathname) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        return;
      e.preventDefault();
      const from = a.getBoundingClientRect();
      const low = from.top + from.height / 2 > window.innerHeight / 2;
      begin(s, from, s === HOME ? "up" : low ? "down" : "up");
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [turn, begin]);

  const left = useRef<string | null>(null);
  const safety = useRef(0);

  // Closing: once the new page is in, the rail is settled under the cover with
  // its transitions off, then the colour pulls back the way it came.
  const uncover = useCallback(() => {
    const el = cover.current;
    const nav = ref.current;
    window.clearTimeout(safety.current);
    left.current = null;
    if (!el || !nav) return setTurn(null);
    nav.dataset.instant = "true";
    pin();
    measure(true);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        delete nav.dataset.instant;
        const exit = (el.dataset.exit ?? "right") as Turn["exit"];
        el.animate(
          [{ clipPath: "inset(0px 0px 0px 0px)" }, { clipPath: EXIT[exit] }],
          { duration: CLOSE_MS, easing: TURN_EASE, fill: "forwards" },
        ).finished.then(
          () => setTurn(null),
          () => setTurn(null),
        );
      }),
    );
  }, [measure, pin]);

  // Opening: the spine grows from where it stands to the whole screen, then the page changes under it.
  useLayoutEffect(() => {
    const el = cover.current;
    if (!turn || !el) return;
    const r = turn.from;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const from = `inset(${r.top}px ${vw - r.right}px ${vh - r.bottom}px ${r.left}px)`;
    const a = el.animate(
      [{ clipPath: from }, { clipPath: "inset(0px 0px 0px 0px)" }],
      {
        duration: OPEN_MS,
        easing: TURN_EASE,
        fill: "forwards",
      },
    );
    let gone = false;
    a.finished.then(
      () => {
        if (gone) return;
        left.current = window.location.pathname;
        router.push(turn.href);
        // If the page never changes (an error, a redirect back), uncover anyway.
        safety.current = window.setTimeout(() => uncover(), 4000);
      },
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [turn, router, uncover]);

  useEffect(() => {
    if (left.current !== null && left.current !== pathname) {
      // A frame for the new page to lay out before it is shown.
      const id = requestAnimationFrame(() => uncover());
      return () => cancelAnimationFrame(id);
    }
  }, [pathname, uncover]);

  useEffect(() => () => window.clearTimeout(safety.current), []);

  /* ── The name ──────────────────────────────────────────────── */

  const onBrandClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.detail === 0 || !plainClick(e)) return;
    e.preventDefault();
    void load3D();
    // The first click goes home straight away; a second one soon after also
    // opens the 3D mark, over wherever the first one is taking them.
    const now = e.timeStamp;
    if (first.current && now - first.current < DOUBLE) {
      first.current = 0;
      setMark3D(true);
      return;
    }
    first.current = now;
    if (window.location.pathname === "/") return scrollTo(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return router.push("/");
    if (turn) return;
    // Home opens out of the name in the intro's ink, and lifts off upward.
    begin(HOME, e.currentTarget.getBoundingClientRect(), "up");
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <nav
      ref={ref}
      className="s-nav"
      aria-label="Main"
      data-top="true"
      data-hidden="false"
      data-dark="false"
      data-collapsed={collapsed}
      data-fold={fold}
      data-open={open}
    >
      <div className="s-nav-plate" ref={plate}>
        <Link
          href="/"
          className="s-nav-brand"
          aria-label="OCE Labs, home"
          onClick={onBrandClick}
          style={
            {
              "--lockup": `${(LOGO * LOCKUP_WIDTH) / LOGO_SIZE}px`,
              "--mark": `${LOGO}px`,
            } as React.CSSProperties
          }
        >
          <Logo size={LOGO} />
        </Link>
        <ProfileButton />
      </div>
      {mark3D && <Logo3D onClose={() => setMark3D(false)} />}

      <div
        className="s-rail-scrim"
        aria-hidden="true"
        onClick={() => setOpen(false)}
      />
      <div className="s-rail">
        <div
          className="s-rail-spines"
          id="s-rail-spines"
          inert={collapsed && !open}
        >
          {spines.map((s, i) => (
            <Link
              key={s.href}
              href={s.href}
              className="s-rail-spine"
              aria-current={s.href === pathname ? "page" : undefined}
              onClick={goTo(s)}
              style={
                { "--c": s.c, "--t": s.t, "--i": i } as React.CSSProperties
              }
            >
              <span className="n s-mono" aria-hidden="true">
                {s.no}
              </span>
              <span className="t">{s.label}</span>
            </Link>
          ))}
        </div>
        <div className="s-rail-end">
          {/* Scrolled down, the name hands over to the mark at the top of the
            Menu spine: the same home link, and the same double tap. */}
          <Link
            href="/"
            className="s-rail-home"
            aria-label="OCE Labs, home"
            inert={!(collapsed && fold)}
            onClick={onBrandClick}
          >
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <path d={MARK_PATH} fill="currentColor" />
            </svg>
          </Link>
          <button
            type="button"
            className="s-rail-menu"
            aria-expanded={open}
            aria-controls="s-rail-spines"
            inert={!collapsed}
            onClick={() => setOpen(!open)}
          >
            <span className="n s-mono" aria-hidden="true">
              {open ? "×" : "≡"}
            </span>
            <span className="t">{open ? "Close" : "Menu"}</span>
          </button>
        </div>
      </div>

      {turn && (
        <div
          ref={cover}
          className="s-turn"
          aria-hidden="true"
          data-exit={turn.exit}
          data-mark={turn.mark || undefined}
          style={{ "--c": turn.c, "--t": turn.t } as React.CSSProperties}
        >
          {turn.mark ? (
            <MarkBands />
          ) : (
            <>
              <span className="s-turn-no s-mono">{turn.no}</span>
              <span className="s-turn-label">{turn.label}</span>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
