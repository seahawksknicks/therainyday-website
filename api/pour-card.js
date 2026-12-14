// Vercel Edge Function: the share card image (1200 x 630) for a Pour Decisions shared-place link, drawn from the
// link itself. Used as og:image so forwarded links (and apps that read the web page) show the same dark card the
// app attaches in Messages. No database, no network beyond the font.
//
// Plain .js with element objects instead of .jsx: this Vercel project does not build .jsx files under /api, so the
// .jsx version answered 404 in production. The place is the hero, and the only mark is "Pour Decisions" (no website
// or company name, Greg, Dec 13, 2026).
//
// Dec 13, 2026 (Greg picked Option A): the name is sized from its measured width so it fills the card, long names
// go to two lines instead of shrinking, the address and the mark are about 1.6x bigger, the top and bottom spacing
// is tighter, and the type line is left out when the type is "Other".

import { ImageResponse } from '@vercel/og';
import { parsePlace, cityLine } from './_pour/place.js';
import { makeMeasurer } from './_pour/ttf-width.js';

export const config = { runtime: 'edge' };

const CHARCOAL = '#2E2A26';
const CREAM = '#F3F0E8';
const STONE = '#C5C0B6';
const COPPER = '#B5682A';

// React element without JSX.
const h = (type, style, ...children) => ({
  type,
  props: { style, children: children.length === 1 ? children[0] : children.filter((c) => c !== null && c !== undefined) },
  key: null,
});

async function font(weight) {
  const css = await (await fetch('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@' + weight)).text();
  const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/);
  if (!src) return null;
  return (await fetch(src[1])).arrayBuffer();
}

// Card name: same 40-character cut with an ellipsis as the preview title.
export const CARD_NAME_LIMIT = 40;
export function cardName(name) {
  const chars = Array.from(String(name).trim().toUpperCase());
  return chars.length > CARD_NAME_LIMIT ? chars.slice(0, CARD_NAME_LIMIT).join('').trimEnd() + '\u2026' : chars.join('');
}

// Size the name to the width it has. One line if it fits at oneMin or larger; otherwise the most even two-line
// split at the largest size that fits; never more than two lines.
export function fitName(name, measure, width, { oneMax, oneMin, twoMax, twoMin }) {
  const one = Math.min(oneMax, (width / measure(name, 100)) * 100);
  const words = name.split(/\s+/).filter(Boolean);
  if (one >= oneMin || words.length < 2) return { lines: [name], size: Math.max(one, twoMin) };
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const longest = Math.max(measure(a, 100), measure(b, 100));
    if (!best || longest < best.longest) best = { lines: [a, b], longest };
  }
  const size = Math.min(twoMax, (width / best.longest) * 100);
  return { lines: best.lines, size: Math.max(size, twoMin) };
}

const SIDE = 64;
const FIT_W = 1200 - 2 * SIDE - 8;
const NAME_FIT = { oneMax: 240, oneMin: 124, twoMax: 170, twoMin: 64 };

export default async function handler(req) {
  const { searchParams } = new URL(req.url);
  const place = parsePlace(searchParams);
  const name = place ? cardName(place.name) : 'POUR DECISIONS';
  const address = place ? place.address : null;
  // The type line is left out when the type is "Other" (many imported places are Other).
  const showType = place && place.type !== 'other';
  const detail = showType ? [place.typeLabel, cityLine(place.address)].filter(Boolean).join(' \u00B7 ').toUpperCase() : '';
  const eyebrow = place ? 'A PLACE SHARED WITH YOU' : 'POUR DECISIONS';

  let fonts = [];
  let boldData = null;
  try {
    const [semi, bold] = await Promise.all([font(600), font(700)]);
    boldData = bold;
    if (semi) fonts.push({ name: 'Barlow Condensed', data: semi, weight: 600, style: 'normal' });
    if (bold) fonts.push({ name: 'Barlow Condensed', data: bold, weight: 700, style: 'normal' });
  } catch (e) {
    fonts = [];
  }
  const condensed = fonts.length ? 'Barlow Condensed' : 'sans-serif';
  // Measure with the bold font the name is drawn in; if it cannot be read, estimate from the character count.
  const measured = boldData ? makeMeasurer(boldData) : null;
  const measure = measured || ((t, s) => Array.from(t).length * s * 0.56);
  const fit = fitName(name, measure, FIT_W, NAME_FIT);
  const rule = () => h('div', { display: 'flex', height: 2, background: 'rgba(197,192,182,0.4)' });

  const tree = h(
    'div',
    { width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: CHARCOAL, padding: '0 ' + SIDE + 'px' },
    h('div', { display: 'flex', justifyContent: 'center', paddingTop: 18, paddingBottom: 14, fontFamily: condensed, fontWeight: 600, fontSize: 34, letterSpacing: 9, color: COPPER }, eyebrow),
    rule(),
    h(
      'div',
      { display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
      ...fit.lines.map((line) =>
        h('div', { display: 'flex', justifyContent: 'center', whiteSpace: 'nowrap', fontFamily: condensed, fontWeight: 700, fontSize: Math.round(fit.size), lineHeight: 0.92, color: CREAM }, line)
      ),
      address ? h('div', { display: 'flex', justifyContent: 'center', textAlign: 'center', maxWidth: '100%', marginTop: 24, fontSize: 48, color: 'rgba(243,240,232,0.82)' }, address) : null,
      detail ? h('div', { display: 'flex', marginTop: 14, fontFamily: condensed, fontWeight: 600, fontSize: 30, letterSpacing: 7, color: STONE }, detail) : null
    ),
    rule(),
    h(
      'div',
      { display: 'flex', alignItems: 'center', paddingTop: 16, paddingBottom: 20 },
      h('div', { display: 'flex', width: 40, height: 5, background: COPPER, marginRight: 18 }),
      h('div', { display: 'flex', fontFamily: condensed, fontWeight: 600, fontSize: 38, letterSpacing: 6, color: STONE }, 'POUR DECISIONS')
    )
  );

  return new ImageResponse(tree, {
    width: 1200,
    height: 630,
    fonts: fonts.length ? fonts : undefined,
    headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' },
  });
}
