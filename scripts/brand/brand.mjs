/*
 * The logo image set, rendered from the outlines in lib/logo.ts, so the PNGs
 * never drift from the logo the site draws:
 *
 *   public/brand/oce-icon.png            1024, square, the source of the favicon
 *   public/brand/oce-avatar.png          1024, square, safe under a round crop
 *   public/brand/oce-mark-{black,white}  1024, the mark alone on transparent
 *   public/brand/oce-lockup-{black,white} 2000 x 400, mark and lettering
 *   public/brand/oce-workspace-logo.png  320 x 64, for the Google Admin console
 *   public/logo-glyph.svg, logo-lockup.svg  in currentColor
 *   app/icon.png (512), app/apple-icon.png (180)  the favicon and touch icon
 *
 *   node scripts/brand/brand.mjs     (npm run brand)
 */
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { LOCKUP_WIDTH, LOGO_SIZE, MARK_PATH, WORDMARK_PATH } from '../../lib/logo.ts';

const root = new URL('../../', import.meta.url).pathname;
const INK = '#131313';
const PAPER = '#ededed';

/** The icon's ground: near-black, lit from the top left. */
const ground = (size, radius) => `
  <defs>
    <radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${size * 0.293}" cy="${size * 0.225}" r="${size * 0.9}">
      <stop offset="0" stop-color="#282828"/>
      <stop offset="1" stop-color="#0c0c0c"/>
    </radialGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#g)"/>`;

/** The mark at `scale` px per logo unit, its top left at (x, y). */
const mark = (x, y, scale, fill) =>
  `<path transform="translate(${x} ${y}) scale(${scale})" fill="${fill}" d="${MARK_PATH}"/>`;
const lockup = (x, y, scale, fill) =>
  `<g transform="translate(${x} ${y}) scale(${scale})" fill="${fill}"><path d="${MARK_PATH}"/><path d="${WORDMARK_PATH}"/></g>`;

const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
const png = (w, h, body, file) => sharp(svg(w, h, body)).png().toFile(root + file);

// The disc is 40 units across. The icon is a sharp square with the mark large
// in it (two thirds of the side), so it still reads in a 16px browser tab.
const icon = svg(1024, 1024, ground(1024, 0) + mark(172, 172, 17, PAPER));
await sharp(icon).png().toFile(root + 'public/brand/oce-icon.png');
await sharp(icon).resize(512).png().toFile(root + 'app/icon.png');
await sharp(icon).resize(180).png().toFile(root + 'app/apple-icon.png');
await png(1024, 1024, ground(1024, 0) + mark(262, 262, 12.5, PAPER), 'public/brand/oce-avatar.png');
await png(1024, 1024, mark(62, 62, 22.5, INK), 'public/brand/oce-mark-black.png');
await png(1024, 1024, mark(62, 62, 22.5, PAPER), 'public/brand/oce-mark-white.png');
await png(2000, 400, lockup(45, 100, 5, INK), 'public/brand/oce-lockup-black.png');
await png(2000, 400, lockup(45, 100, 5, PAPER), 'public/brand/oce-lockup-white.png');
// Fitted to its width with 8px either side, whatever the lettering's length.
const ws = (320 - 16) / LOCKUP_WIDTH;
await png(320, 64, lockup(8, (64 - LOGO_SIZE * ws) / 2, ws, INK), 'public/brand/oce-workspace-logo.png');

writeFileSync(
  root + 'public/logo-glyph.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LOGO_SIZE} ${LOGO_SIZE}" fill="currentColor">\n  <path d="${MARK_PATH}"/>\n</svg>\n`,
);
writeFileSync(
  root + 'public/logo-lockup.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LOCKUP_WIDTH} ${LOGO_SIZE}" fill="currentColor">\n  <path d="${MARK_PATH}"/>\n  <path d="${WORDMARK_PATH}"/>\n</svg>\n`,
);
console.log('brand set written');
