// Vercel Edge Function: the share card image (1200 x 630) for a Pour Decisions shared-place link, drawn from the
// link itself. Used as og:image so forwarded links (and apps that read the web page) show the same dark card the
// app attaches in Messages. No database, no network beyond the font.

import { ImageResponse } from '@vercel/og';
import { parsePlace, cityLine } from './_pour/place.js';

export const config = { runtime: 'edge' };

const CHARCOAL = '#2E2A26';
const CREAM = '#F3F0E8';
const STONE = '#C5C0B6';
const COPPER = '#B5682A';

async function font(weight) {
  const css = await (await fetch('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@' + weight)).text();
  const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/);
  if (!src) return null;
  return (await fetch(src[1])).arrayBuffer();
}

export default async function handler(req) {
  const { searchParams } = new URL(req.url);
  const place = parsePlace(searchParams);
  const name = place ? place.name.toUpperCase() : 'POUR DECISIONS';
  const address = place ? place.address : null;
  const detail = place ? [place.typeLabel, cityLine(place.address)].filter(Boolean).join(' \u00B7 ').toUpperCase() : '';
  const eyebrow = place ? 'A PLACE SHARED WITH YOU' : 'THE RAINY DAY COMPANY';
  const nameSize = name.length > 34 ? 64 : name.length > 22 ? 80 : 96;

  let fonts = [];
  try {
    const [semi, bold] = await Promise.all([font(600), font(700)]);
    if (semi) fonts.push({ name: 'Barlow Condensed', data: semi, weight: 600, style: 'normal' });
    if (bold) fonts.push({ name: 'Barlow Condensed', data: bold, weight: 700, style: 'normal' });
  } catch (e) {
    fonts = [];
  }
  const condensed = fonts.length ? 'Barlow Condensed' : 'sans-serif';

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: CHARCOAL, padding: '0 68px' }}>
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 34, paddingBottom: 26, fontFamily: condensed, fontWeight: 600, fontSize: 26, letterSpacing: 8, color: COPPER }}>
          {eyebrow}
        </div>
        <div style={{ display: 'flex', height: 2, background: 'rgba(197,192,182,0.4)' }} />
        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', textAlign: 'center', justifyContent: 'center', fontFamily: condensed, fontWeight: 700, fontSize: nameSize, lineHeight: 1, color: CREAM }}>
            {name}
          </div>
          {address ? (
            <div style={{ display: 'flex', marginTop: 20, fontSize: 30, color: 'rgba(243,240,232,0.78)' }}>{address}</div>
          ) : null}
          {detail ? (
            <div style={{ display: 'flex', marginTop: 14, fontFamily: condensed, fontWeight: 600, fontSize: 24, letterSpacing: 6, color: STONE }}>{detail}</div>
          ) : null}
        </div>
        <div style={{ display: 'flex', height: 2, background: 'rgba(197,192,182,0.4)' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: 26, paddingBottom: 30 }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontFamily: condensed, fontWeight: 700, fontSize: 26, lineHeight: 1, color: CREAM }}>POUR</div>
            <div style={{ display: 'flex', fontFamily: condensed, fontWeight: 700, fontSize: 26, lineHeight: 1, color: CREAM }}>DECISIONS</div>
            <div style={{ display: 'flex', width: 44, height: 4, background: COPPER, marginTop: 8 }} />
          </div>
          <div style={{ display: 'flex', fontFamily: condensed, fontWeight: 600, fontSize: 24, letterSpacing: 6, color: STONE }}>THERAINYDAY.CO</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: fonts.length ? fonts : undefined, headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } }
  );
}
