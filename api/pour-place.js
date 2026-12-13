// Vercel Serverless Function: the page a Pour Decisions shared-place link opens when the app is not installed
// (with the app, iOS Universal Links and Android App Links open the app instead, via /.well-known).
// Renders the place from the link itself, with Open Graph tags so forwarded links show the place card.
// No database, no tracking, no auto-redirect to the app (that shows an error when the app is missing).

import { parsePlace, placeQuery, appleMapsUrl, googleMapsUrl, escapeHtml } from './_pour/place.js';

const SITE = 'https://www.therainyday.co';

export default function handler(req, res) {
  const url = new URL(req.url, SITE);
  const place = parsePlace(url.searchParams);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=86400');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.status(200).send(render(place));
}

export function render(place) {
  const q = place ? placeQuery(place) : '';
  const title = place ? place.name + ' \u00B7 Pour Decisions' : 'Pour Decisions';
  const description = place
    ? [place.typeLabel, place.address].filter(Boolean).join(' \u00B7 ') + ' \u2014 shared from Pour Decisions'
    : 'A place shared from Pour Decisions';
  const image = place ? SITE + '/api/pour-card?' + q : SITE + '/pour-share-card.png';
  const pageUrl = place ? SITE + '/pour/p?' + q : SITE + '/pour/p';
  const e = escapeHtml;
  const body = place
    ? '<div class="eyebrow">A place shared with you</div>\n' +
      '<div class="hr"></div>\n' +
      '<h1 class="name">' + e(place.name) + '</h1>\n' +
      (place.address ? '<p class="addr">' + e(place.address) + '</p>\n' : '') +
      '<p class="type">' + e(place.typeLabel) + '</p>\n' +
      '<p class="msg">A friend shared this place from Pour Decisions. Open it in the app to add it to your Want to go.</p>\n' +
      '<a class="open" href="' + e('pourdecisions://place?' + q) + '">Open in Pour Decisions</a>\n' +
      '<div class="soon"><div class="h">Pour Decisions is coming soon</div><div class="s">App Store and Google Play links go here once the apps are released.</div></div>\n' +
      '<div class="maps"><a href="' + e(appleMapsUrl(place)) + '" rel="noopener">Apple Maps</a><a href="' + e(googleMapsUrl(place)) + '" rel="noopener">Google Maps</a></div>\n'
    : '<div class="eyebrow">Pour Decisions</div>\n<div class="hr"></div>\n' +
      '<h1 class="name small">This link is incomplete</h1>\n' +
      '<p class="msg">Ask your friend to share the place again from Pour Decisions.</p>\n' +
      '<a class="open" href="/">Go to therainyday.co</a>\n';
  return '<!doctype html>\n<html lang="en">\n<head>\n' +
    '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + e(title) + '</title>\n' +
    '<meta name="description" content="' + e(description) + '">\n' +
    '<meta property="og:site_name" content="Pour Decisions">\n' +
    '<meta property="og:type" content="website">\n' +
    '<meta property="og:title" content="' + e(title) + '">\n' +
    '<meta property="og:description" content="' + e(description) + '">\n' +
    '<meta property="og:url" content="' + e(pageUrl) + '">\n' +
    '<meta property="og:image" content="' + e(image) + '">\n' +
    '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<meta name="twitter:title" content="' + e(title) + '">\n' +
    '<meta name="twitter:image" content="' + e(image) + '">\n' +
    '<meta name="theme-color" content="#2E2A26">\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Inter:wght@400;500&display=swap" rel="stylesheet">\n' +
    '<style>\n' + CSS + '</style>\n</head>\n<body>\n<main class="page">\n' + body +
    '<footer class="foot"><div class="wm">Pour<br>Decisions<i></i></div><div class="site">The Rainy Day Company</div></footer>\n' +
    '</main>\n</body>\n</html>\n';
}

const CSS = [
  '*{margin:0;padding:0;box-sizing:border-box}',
  'html,body{background:#2E2A26;color:#F3F0E8;font-family:Inter,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}',
  '.page{max-width:460px;margin:0 auto;padding:40px 24px 32px}',
  '.eyebrow{font-family:"Barlow Condensed",sans-serif;font-weight:600;font-size:14px;letter-spacing:.26em;text-transform:uppercase;color:#D08A52;text-align:center}',
  '.hr{height:1px;background:rgba(197,192,182,.28);margin:16px 0 22px}',
  '.name{font-family:"Barlow Condensed",sans-serif;font-weight:600;font-size:52px;line-height:.96;letter-spacing:.015em;text-transform:uppercase;text-align:center;overflow-wrap:anywhere}',
  '.name.small{font-size:36px}',
  '.addr{font-size:16px;color:#C5C0B6;text-align:center;margin-top:14px}',
  '.type{font-family:"Barlow Condensed",sans-serif;font-size:15px;letter-spacing:.2em;text-transform:uppercase;color:#C5C0B6;text-align:center;margin-top:6px}',
  '.msg{font-size:15px;line-height:1.45;color:#E3DDD2;text-align:center;margin:24px 8px 0}',
  'a{color:inherit;text-decoration:none}',
  '.open{margin-top:22px;min-height:52px;border-radius:6px;background:#B5682A;color:#F6EBDD;display:flex;align-items:center;justify-content:center;font-family:"Barlow Condensed",sans-serif;font-weight:600;font-size:18px;letter-spacing:.16em;text-transform:uppercase}',
  '.soon{margin-top:18px;border:1px solid rgba(197,192,182,.35);border-radius:6px;padding:14px 14px 12px;text-align:center}',
  '.soon .h{font-family:"Barlow Condensed",sans-serif;font-weight:600;font-size:15px;letter-spacing:.18em;text-transform:uppercase}',
  '.soon .s{font-size:13px;color:#C5C0B6;margin-top:4px;line-height:1.4}',
  '.maps{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}',
  '.maps a{min-height:46px;border:1px solid rgba(243,240,232,.5);border-radius:6px;display:flex;align-items:center;justify-content:center;font-family:"Barlow Condensed",sans-serif;font-weight:600;font-size:15px;letter-spacing:.16em;text-transform:uppercase}',
  '.foot{margin-top:30px;padding-top:16px;border-top:1px solid rgba(197,192,182,.28);display:flex;justify-content:space-between;align-items:flex-end}',
  '.wm{font-family:"Barlow Condensed",sans-serif;font-weight:700;font-size:18px;line-height:.9;letter-spacing:.05em;text-transform:uppercase}',
  '.wm i{display:block;width:26px;height:3px;background:#B5682A;margin-top:5px}',
  '.site{font-family:"Barlow Condensed",sans-serif;font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:#C5C0B6}',
].join('\n') + '\n';
