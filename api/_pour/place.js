// Pour Decisions shared places: reads the link a friend texted, the same rules as the apps' PlaceLink.
// https://www.therainyday.co/pour/p?v=1&n=<name>&a=<address>&lat=<lat>&lon=<lon>&t=<type>[&ap=&gp=]
// Public place facts only. No database, no network: everything is in the link.

export const TYPE_LABELS = {
  breweries: 'Brewery',
  distilleries: 'Distillery',
  vineyards: 'Vineyard',
  bars_restaurants: 'Bar or restaurant',
  other: 'Other',
};

const clip = (value, limit) => {
  const chars = Array.from(value);
  return chars.length <= limit ? value : chars.slice(0, limit).join('');
};

const clean = (value) => {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text ? text : null;
};

// params: URLSearchParams (decodes %XX and + as a space, same as the apps)
export function parsePlace(params) {
  if (params.get('v') !== '1') return null;
  const name = clean(params.get('n'));
  const lat = Number(params.get('lat'));
  const lon = Number(params.get('lon'));
  if (!name || params.get('lat') === null || params.get('lon') === null) return null;
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) return null;
  const t = params.get('t');
  const type = Object.prototype.hasOwnProperty.call(TYPE_LABELS, t) ? t : 'other';
  const address = clean(params.get('a'));
  const ap = clean(params.get('ap'));
  const gp = clean(params.get('gp'));
  return {
    name: clip(name, 200),
    address: address ? clip(address, 300) : null,
    lat,
    lon,
    type,
    typeLabel: TYPE_LABELS[type],
    ap: ap ? clip(ap, 300) : null,
    gp: gp ? clip(gp, 300) : null,
  };
}

// Same encoding as the apps: everything except ASCII letters, digits and - . _ ~ is percent-encoded.
export const enc = (value) =>
  encodeURIComponent(value).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());

export function coordinate(value) {
  let text = value.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
  return text === '-0' ? '0' : text;
}

export function placeQuery(p) {
  const items = [['v', '1'], ['n', p.name]];
  if (p.address) items.push(['a', p.address]);
  items.push(['lat', coordinate(p.lat)], ['lon', coordinate(p.lon)], ['t', p.type]);
  if (p.ap) items.push(['ap', p.ap]);
  if (p.gp) items.push(['gp', p.gp]);
  return items.map(([k, v]) => k + '=' + enc(v)).join('&');
}

export const appleMapsUrl = (p) => 'https://maps.apple.com/?ll=' + coordinate(p.lat) + ',' + coordinate(p.lon) + '&q=' + enc(p.name);
export const googleMapsUrl = (p) => 'https://www.google.com/maps/search/?api=1&query=' + coordinate(p.lat) + '%2C' + coordinate(p.lon);

// "Portland, OR" from "1182 Alder St, Portland, OR 97214", like the app's card.
export function cityLine(address) {
  const pieces = (address || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (pieces.length < 3) return null;
  const city = pieces[pieces.length - 2];
  const state = pieces[pieces.length - 1].split(' ')[0] || '';
  return state ? city + ', ' + state : city;
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Link preview title: "<Place name> · via Pour Decisions". A long name is cut with an ellipsis (40 characters,
// same as the apps' PlaceLink.previewTitle); the suffix is never cut. The suffix makes the "therainyday.co" line
// under the title read as the app's site, not the place's owner (Dec 13, 2026).
export const PREVIEW_NAME_LIMIT = 40;

export function previewTitle(name) {
  const chars = Array.from(String(name).trim());
  const shown = chars.length > PREVIEW_NAME_LIMIT ? chars.slice(0, PREVIEW_NAME_LIMIT).join('').trimEnd() + '\u2026' : chars.join('');
  return shown + ' \u00B7 via Pour Decisions';
}
