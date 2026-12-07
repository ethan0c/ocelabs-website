import type { Metadata } from 'next';
import { DM_Mono, Instrument_Sans } from 'next/font/google';
import './globals.css';
import './site.css';
import SmoothScroll from '@/components/SmoothScroll';
import { share } from '@/lib/share';
import SurfaceSync from '@/components/site/Surface';
import TabTitle from '@/components/site/TabTitle';
import SiteNav from '@/components/site/SiteNav';
import SiteFooter from '@/components/site/SiteFooter';
import MarkBands from '@/components/site/MarkBands';
import JsonLd from '@/components/JsonLd';
import { studio, website } from '@/lib/seo';
import Motion from '@/components/Motion';

/*
 * One typeface, one weight. Instrument Sans is a clean grotesque, a little
 * narrow and sharp at the ends, so it has a voice of its own at display sizes
 * while staying quiet in body copy. The logo's heavier lettering is drawn as
 * outlines (lib/logo.ts), which keeps this to a single font file.
 */
const sans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400'],
  display: 'swap',
});

/* Labels and numbering only, site and studio alike. DM Mono's rounder,
   softer letters sit closer to Instrument Sans than a technical mono. */
const mono = DM_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.ocelabs.xyz'),
  title: 'OCE Labs',
  description:
    'OCE Labs designs brands and builds websites and apps for founders and small businesses, from the first sketch to launch.',
  /* Favicon and Apple touch icon come from app/icon.png and app/apple-icon.png,
     both cut from public/brand/oce-icon.png. */
  ...share(
    'OCE Labs',
    'From idea to launch, together. Brands, websites, and apps by OCE Labs.',
    'home',
    'OCE Labs. From idea to launch, together.',
  ),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // One look for every route, always light. The inline script marks tool and
  // document routes before hydration, so the server's markup and the client's
  // legitimately differ; React is told to expect it.
  return (
    <html
      lang="en"
      data-theme="light"
      data-surface="site"
      className={`${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Same rule as isTool in lib/surface.ts, applied before first paint so
            those pages never flash at the site's display sizes. Also drops the
            theme choice older visits may have stored, and on the first page of
            a visit (not the tools, not with reduced motion) turns on the intro,
            the .s-intro below (only when the visit starts on the home page, so
            someone sent straight to Contact or Starter isn't kept waiting),
            pure CSS so it covers the very first paint. It
            holds while the shape builds underneath, and lifts once the shape
            has drawn (ShapeCanvas calls __oceIntroReady), after 1.8s at the
            least and 4.5s at the most. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{localStorage.removeItem('theme');var d=document.documentElement;if(/^\\/(studio|pricing|p|q)(\\/|$)/.test(location.pathname))d.setAttribute('data-tool','');else if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.setAttribute('data-motion','');setTimeout(function(){if(!window.__oceMotion)d.removeAttribute('data-motion')},8000);if(location.pathname==='/'&&!sessionStorage.getItem('oce-intro')){d.setAttribute('data-intro','hold');sessionStorage.setItem('oce-intro','1');var t0=Date.now(),lift=function(){if(d.getAttribute('data-intro')!=='hold')return;d.setAttribute('data-intro','lift');setTimeout(function(){d.removeAttribute('data-intro')},1400)};window.__oceIntroReady=function(){setTimeout(lift,Math.max(0,1800-(Date.now()-t0)))};setTimeout(lift,4500);}}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <div className="s-intro" aria-hidden="true">
          <MarkBands />
        </div>
        <JsonLd graph={[studio, website]} />
        <SmoothScroll />
        <Motion />
        <SurfaceSync />
        <TabTitle />
        <a href="#main" className="s-skip">
          Skip to content
        </a>
        <SiteNav />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
