# Pour Decisions shared-place links

A friend texts a place from Pour Decisions as `https://www.therainyday.co/pour/p?v=1&n=<name>&a=<address>&lat=<lat>&lon=<lon>&t=<type>`.
The link carries public place facts only (name, address, coordinates, place type). No notes, favorites, companions or visits.

- With the app installed, iOS Universal Links (`.well-known/apple-app-site-association`, `/pour/*` for `YQ976WND74.co.therainyday.pourdecisions`)
  and Android App Links (`.well-known/assetlinks.json`, package `co.therainyday.pourdecisions`) open the app, which asks before saving anything.
- Without the app, `/pour/p` is served by `api/pour-place.js`: the place, "Open in Pour Decisions", a coming-soon note, and Apple/Google Maps buttons.
  It never jumps to the app on its own.
- `api/pour-card.jsx` draws the 1200x630 share card from the link (used as og:image). `pour-share-card.png` is the card for an incomplete link.

## assetlinks.json fingerprints (Pour Decisions)

1. `F2:EB:…:84:50` is the current upload/debug signing key on the build Mac (how test builds are signed today).
2. **`00:00:…:00` is a PLACEHOLDER for the Google Play app signing key.** It matches no certificate and does nothing.
   Replace it with the SHA-256 from Play Console > App integrity > App signing once the Play app exists (needs Greg's approval).
   Until then, App Links verify only for builds signed with key 1.

The Libations entries in both files are unchanged.
