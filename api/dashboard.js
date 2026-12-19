// Vercel Serverless Function: password-protected Product Board.
// /dashboard is rewritten here (see vercel.json). The board is only returned
// after server-side Basic Auth succeeds. The username and password come from
// Vercel environment variables, never from the repo. If they are not set, the
// page stays locked (503) instead of opening up.

import { readFileSync } from 'fs';
import { join } from 'path';
import { timingSafeEqual } from 'crypto';
import { STRUCTURE } from './_dashboard/structure.js';

const DATA_PATH = join(process.cwd(), 'api', '_dashboard', 'data.json');

export default async function handler(req, res) {
  const username = process.env.DASHBOARD_USERNAME;
  const password = process.env.DASHBOARD_PASSWORD;

  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');

  if (!username || !password) {
    return res.status(503).send('Dashboard sign-in is not set up yet.');
  }

  if (!isAuthorized(req.headers.authorization, username, password)) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Rainy Day Product Board", charset="UTF-8"');
    return res.status(401).send('Sign-in required.');
  }

  let data;
  try {
    data = JSON.parse(readFileSync(DATA_PATH, 'utf8'));
  } catch (_) {
    return res.status(500).send('The board data could not be read.');
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(render(data));
}

function isAuthorized(header, expectedUser, expectedPassword) {
  if (!header || !header.startsWith('Basic ')) return false;
  let decoded;
  try {
    decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  } catch (_) {
    return false;
  }
  const i = decoded.indexOf(':');
  if (i < 0) return false;
  // Check both, so the time taken doesn't show which one was wrong.
  const userOk = safeEqual(decoded.slice(0, i), expectedUser);
  const passOk = safeEqual(decoded.slice(i + 1), expectedPassword);
  return userOk && passOk;
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const TONES = new Set(['danger', 'warning', 'success']);

function row(item) {
  // The owner is shown only when someone has explicitly claimed the item.
  const sub = [item.owner ? 'Owner: ' + esc(item.owner) : '', item.meta ? esc(item.meta) : '']
    .filter(Boolean)
    .join(' · ');
  const tone = TONES.has(item.tone) ? item.tone : 'plain';
  return `<li class="row">
      ${item.lead ? `<span class="lead">${esc(item.lead)}</span>` : ''}
      <span class="main"><span class="title">${esc(item.title)}</span>${sub ? `<span class="meta">${sub}</span>` : ''}</span>
      ${item.status ? `<span class="pill ${tone}">${esc(item.status)}</span>` : ''}
    </li>`;
}

function section(heading, items, emptyText) {
  const list = Array.isArray(items) ? items : [];
  return `<section>
    <h2>${esc(heading)}</h2>
    ${list.length ? `<ul class="rows">${list.map(row).join('')}</ul>` : `<p class="empty">${esc(emptyText)}</p>`}
  </section>`;
}

function nodeById(id) {
  return (STRUCTURE.nodes || []).find((n) => n.id === id);
}

function categoryLabel(id) {
  const cat = (STRUCTURE.categories || []).find((c) => c.id === id);
  return cat ? cat.label : '';
}

function orgNode(id) {
  const node = nodeById(id);
  if (!node) return '';
  return `<article class="org-node cat-${esc(node.category)}" data-node="${esc(node.id)}">
      <p class="org-cat">${esc(categoryLabel(node.category))}</p>
      <h3 class="org-name">${esc(node.name)}</h3>
      <p class="org-role">${esc(node.role)}</p>
      <p class="org-summary">${esc(node.summary)}</p>
    </article>`;
}

function splitConnector() {
  return `<div class="org-join org-join-split" aria-hidden="true">
      <span class="col"><span class="leg down"></span></span>
      <span class="mid"><span class="stem"></span></span>
      <span class="col"><span class="leg down"></span></span>
      <span class="bar"></span>
    </div>`;
}

function mergeConnector() {
  return `<div class="org-join org-join-merge" aria-hidden="true">
      <span class="col"><span class="leg"></span></span>
      <span class="mid"><span class="stem down"></span></span>
      <span class="col"><span class="leg"></span></span>
      <span class="bar"></span>
    </div>`;
}

function verticalConnector(both) {
  return `<div class="org-join org-join-v${both ? ' both' : ''}" aria-hidden="true">
      <span class="stem${both ? ' both' : ' down'}"></span>
    </div>`;
}

function pairConnector() {
  return `<div class="org-between" aria-hidden="true">
      <span class="across"></span>
      <span class="org-between-label">Two-way</span>
    </div>`;
}

function renderLayer(layer) {
  const ids = Array.isArray(layer.nodes) ? layer.nodes : [];
  if (ids.length === 2) {
    const between = layer.between === 'both' ? pairConnector() : '<div class="org-between-spacer"></div>';
    return `<div class="org-layer org-layer-pair">${orgNode(ids[0])}${between}${orgNode(ids[1])}</div>`;
  }
  return `<div class="org-layer org-layer-single">${ids.map(orgNode).join('')}</div>`;
}

function connectorBetween(prev, next) {
  const prevCount = (prev.nodes || []).length;
  const nextCount = (next.nodes || []).length;
  const both = (STRUCTURE.connections || []).some((c) => {
    if (c.dir !== 'both') return false;
    const prevIds = prev.nodes || [];
    const nextIds = next.nodes || [];
    return (
      (prevIds.includes(c.from) && nextIds.includes(c.to)) ||
      (prevIds.includes(c.to) && nextIds.includes(c.from))
    );
  });
  if (prevCount === 1 && nextCount === 2) return splitConnector();
  if (prevCount === 2 && nextCount === 1) return mergeConnector();
  return verticalConnector(both);
}

function renderOrgChart() {
  const layers = Array.isArray(STRUCTURE.layers) ? STRUCTURE.layers : [];
  const parts = [];
  layers.forEach((layer, i) => {
    if (i > 0) parts.push(connectorBetween(layers[i - 1], layer));
    parts.push(renderLayer(layer));
  });
  return `<div class="org-chart">${parts.join('')}</div>`;
}

function renderStructure() {
  const categories = Array.isArray(STRUCTURE.categories) ? STRUCTURE.categories : [];
  const principles = Array.isArray(STRUCTURE.principles) ? STRUCTURE.principles : [];
  return `<div class="structure-head">
      <p class="eyebrow">Structure</p>
      <h1>${esc(STRUCTURE.heading || 'AI Operating Model')}</h1>
      <p class="asof">${esc(STRUCTURE.intro || '')}</p>
    </div>
    <ul class="legend" aria-label="Role categories">
      ${categories
        .map(
          (c) =>
            `<li class="legend-item cat-${esc(c.id)}"><span class="legend-swatch"></span>${esc(c.label)}</li>`
        )
        .join('')}
    </ul>
    <section class="org-panel">
      <h2>Organizational structure</h2>
      ${renderOrgChart()}
    </section>
    <section>
      <h2>Operating principles</h2>
      <ul class="plain">${principles.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </section>`;
}

function renderBoard(d) {
  const count = (k) => (Array.isArray(d[k]) ? d[k].length : 0);
  const metrics = [
    ['Needs a decision', count('needsDecision'), count('needsDecision') ? 'warning' : ''],
    ['In progress', count('inProgress'), ''],
    ['On hold', count('onHold'), ''],
    ['Done this week', count('doneThisWeek'), 'success'],
  ];
  const approvals = Array.isArray(d.howApprovalsWork) ? d.howApprovalsWork : [];
  return `<h1>${esc(d.title || 'Product Board')}</h1>
    <p class="asof">${d.asOf ? 'As of ' + esc(d.asOf) + '.' : ''}</p>
    <div class="metrics">
      ${metrics.map(([l, n, t]) => `<div class="metric ${t}"><div class="n">${n}</div><div class="l">${esc(l)}</div></div>`).join('')}
    </div>
    ${section('Needs a decision', d.needsDecision, 'Nothing right now.')}
    ${section('In progress', d.inProgress, 'Nothing right now.')}
    ${section('On hold', d.onHold, 'Nothing on hold.')}
    ${section('Done this week', d.doneThisWeek, 'Nothing yet this week.')}
    <section>
      <h2>How approvals work</h2>
      <ul class="plain">${approvals.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </section>`;
}

function render(d) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(d.title || 'Product Board')} — The Rainy Day Company</title>
  <meta name="robots" content="noindex, nofollow, noarchive">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #0d1117; --surface: #161e28; --border: rgba(255,255,255,0.07);
      --amber: #c8913a; --gold: #e8c470; --text: #e8e0d4; --muted: #8a8078;
      --green: #4ade80; --red: #f87171; --yellow: #fbbf24;
      --infra: #7aa2c8; --review: #9caf88;
    }
    body { background: var(--bg); color: var(--text); font-family: 'DM Sans', sans-serif; font-weight: 300; line-height: 1.55; -webkit-font-smoothing: antialiased; overflow-x: hidden; }
    .wrap { max-width: 720px; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
    body.tab-structure .wrap { max-width: 980px; }
    .brand { font-family: 'Cormorant Garamond', serif; color: var(--amber); font-size: 1.05rem; letter-spacing: 0.04em; }
    h1 { font-family: 'Cormorant Garamond', serif; font-weight: 400; font-size: 2.2rem; line-height: 1.15; margin: 0.6rem 0 0.3rem; }
    .asof { color: var(--muted); font-size: 0.85rem; margin-bottom: 1.75rem; }
    .eyebrow { font-size: 0.68rem; letter-spacing: 0.18em; text-transform: uppercase; color: var(--amber); margin-top: 0.85rem; }
    .tabs { display: flex; gap: 0.35rem; margin: 1.15rem 0 1.5rem; border-bottom: 1px solid var(--border); }
    .tab { appearance: none; background: none; border: 0; border-bottom: 2px solid transparent; color: var(--muted); cursor: pointer; font-family: inherit; font-size: 0.78rem; font-weight: 400; letter-spacing: 0.1em; text-transform: uppercase; padding: 0.55rem 0.85rem 0.7rem; margin-bottom: -1px; }
    .tab:hover { color: var(--text); }
    .tab[aria-selected="true"] { color: var(--gold); border-bottom-color: var(--amber); }
    .panel[hidden] { display: none; }
    .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.75rem; margin-bottom: 2.25rem; }
    .metric { background: var(--surface); border: 1px solid var(--border); border-radius: 4px; padding: 0.9rem 0.9rem 0.8rem; }
    .metric .n { font-family: 'Cormorant Garamond', serif; font-size: 2.3rem; line-height: 1; }
    .metric.warning .n { color: var(--yellow); }
    .metric.success .n { color: var(--green); }
    .metric .l { color: var(--muted); font-size: 0.72rem; letter-spacing: 0.08em; text-transform: uppercase; margin-top: 0.45rem; line-height: 1.3; }
    section { margin-bottom: 2rem; }
    h2 { font-family: 'Cormorant Garamond', serif; font-weight: 400; font-size: 1.45rem; margin-bottom: 0.6rem; padding-bottom: 0.45rem; border-bottom: 1px solid var(--border); }
    .rows { list-style: none; }
    .row { display: flex; align-items: center; gap: 0.75rem; padding: 0.7rem 0; border-bottom: 1px solid var(--border); }
    .row:last-child { border-bottom: 0; }
    .lead { color: var(--muted); font-size: 0.78rem; min-width: 3.4rem; }
    .main { flex: 1; min-width: 0; }
    .title { display: block; font-size: 0.95rem; font-weight: 400; }
    .meta { display: block; color: var(--muted); font-size: 0.78rem; }
    .pill { font-size: 0.68rem; letter-spacing: 0.08em; text-transform: uppercase; white-space: nowrap; padding: 0.22rem 0.55rem; border-radius: 2px; border: 1px solid var(--border); color: var(--muted); }
    .pill.danger { color: var(--red); border-color: rgba(248,113,113,0.4); background: rgba(248,113,113,0.1); }
    .pill.warning { color: var(--yellow); border-color: rgba(251,191,36,0.4); background: rgba(251,191,36,0.1); }
    .pill.success { color: var(--green); border-color: rgba(74,222,128,0.4); background: rgba(74,222,128,0.1); }
    .empty { color: var(--muted); font-size: 0.9rem; padding: 0.4rem 0; }
    ul.plain { list-style: none; }
    ul.plain li { position: relative; padding: 0.35rem 0 0.35rem 1.1rem; font-size: 0.95rem; }
    ul.plain li::before { content: '—'; position: absolute; left: 0; color: var(--amber); }
    .legend { display: flex; flex-wrap: wrap; gap: 0.55rem 1rem; list-style: none; margin: -0.4rem 0 1.6rem; }
    .legend-item { display: inline-flex; align-items: center; gap: 0.45rem; color: var(--muted); font-size: 0.75rem; letter-spacing: 0.04em; }
    .legend-swatch { width: 0.7rem; height: 0.7rem; border-radius: 2px; background: currentColor; }
    .cat-human { color: var(--amber); }
    .cat-agent { color: var(--gold); }
    .cat-infra { color: var(--infra); }
    .cat-reviewer { color: var(--review); }
    .org-panel { margin-bottom: 2.25rem; }
    .org-chart { background: var(--surface); border: 1px solid var(--border); border-radius: 4px; padding: 1.35rem 1.1rem 1.5rem; }
    .org-layer { display: flex; justify-content: center; }
    .org-layer-pair, .org-join-split, .org-join-merge { --pair-gap: 0.65rem; --pair-mid: 3.6rem; display: grid; grid-template-columns: minmax(0, 1fr) var(--pair-mid) minmax(0, 1fr); gap: var(--pair-gap); align-items: stretch; }
    .org-layer-single .org-node { width: min(100%, 22.5rem); }
    .org-node { background: #121922; border: 1px solid var(--border); border-top: 2px solid currentColor; border-radius: 4px; padding: 0.85rem 0.9rem 0.95rem; min-width: 0; }
    .org-cat { font-size: 0.62rem; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 0.35rem; }
    .org-name { font-family: 'Cormorant Garamond', serif; font-weight: 400; font-size: 1.45rem; line-height: 1.1; color: var(--text); }
    .org-role { color: var(--gold); font-size: 0.78rem; margin-top: 0.2rem; }
    .org-summary { color: var(--muted); font-size: 0.8rem; line-height: 1.45; margin-top: 0.45rem; }
    .org-join { position: relative; height: 52px; color: var(--amber); }
    .org-join .stem, .org-join .leg, .org-join .bar, .org-between .across { background: currentColor; }
    .org-join .col, .org-join .mid { position: relative; }
    .org-join .stem, .org-join .leg { position: absolute; left: 50%; width: 1.5px; transform: translateX(-50%); }
    .org-join-split .stem { top: 0; height: 16px; }
    .org-join-split .bar, .org-join-merge .bar { position: absolute; top: 16px; height: 1.5px; left: calc((100% - var(--pair-mid) - 2 * var(--pair-gap)) / 4); right: calc((100% - var(--pair-mid) - 2 * var(--pair-gap)) / 4); }
    .org-join-split .leg { top: 16px; height: 28px; }
    .org-join-merge .leg { top: 0; height: 16px; }
    .org-join-merge .stem.down { top: 16px; height: 28px; }
    .org-join .leg.down::after, .org-join .stem.down::after, .org-join-v .stem::after, .org-between .across::before, .org-between .across::after, .org-join-v.both .stem::before {
      content: ''; position: absolute; width: 0; height: 0; border-style: solid;
    }
    .org-join .leg.down::after, .org-join .stem.down::after, .org-join-v .stem::after {
      left: 50%; bottom: -1px; transform: translateX(-50%);
      border-width: 7px 4.5px 0 4.5px; border-color: currentColor transparent transparent transparent;
    }
    .org-join-v { display: flex; justify-content: center; }
    .org-join-v .stem { top: 0; height: 44px; }
    .org-join-v.both .stem { top: 8px; height: 36px; }
    .org-join-v.both .stem::before {
      left: 50%; top: -1px; transform: translateX(-50%);
      border-width: 0 4.5px 7px 4.5px; border-color: transparent transparent currentColor transparent;
    }
    .org-between { display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--amber); width: 100%; min-width: 0; padding: 0 0.15rem; }
    .org-between .across { position: relative; display: block; width: 52px; height: 1.5px; }
    .org-between .across::before {
      left: -1px; top: 50%; transform: translateY(-50%);
      border-width: 4.5px 7px 4.5px 0; border-color: transparent currentColor transparent transparent;
    }
    .org-between .across::after {
      right: -1px; top: 50%; transform: translateY(-50%);
      border-width: 4.5px 0 4.5px 7px; border-color: transparent transparent transparent currentColor;
    }
    .org-between-label { color: var(--muted); font-size: 0.62rem; letter-spacing: 0.08em; text-transform: uppercase; margin-top: 0.35rem; white-space: nowrap; }
    .org-between-spacer { width: 1.25rem; }
    @media (max-width: 560px) {
      h1 { font-size: 1.8rem; }
      .metrics { grid-template-columns: repeat(2, 1fr); }
      .row { align-items: flex-start; flex-wrap: wrap; }
      .lead { min-width: 100%; }
      .pill { margin-left: auto; }
      .tabs { margin-top: 0.9rem; }
      .tab { flex: 1; padding-left: 0.4rem; padding-right: 0.4rem; }
      .org-chart { padding: 1rem 0.7rem 1.15rem; }
      .org-layer-pair, .org-join-split, .org-join-merge { --pair-gap: 0.4rem; --pair-mid: 2.7rem; }
      .org-node { padding: 0.7rem 0.65rem 0.75rem; }
      .org-name { font-size: 1.2rem; }
      .org-summary { font-size: 0.74rem; }
      .org-between { min-width: 2.7rem; }
      .org-between .across { width: 38px; }
      .org-between-label { font-size: 0.5rem; letter-spacing: 0.04em; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="brand">The Rainy Day Co.</div>
    <div class="tabs" role="tablist" aria-label="Dashboard sections">
      <button class="tab" type="button" role="tab" id="tab-board" aria-controls="panel-board" aria-selected="true" data-tab="board">Product Board</button>
      <button class="tab" type="button" role="tab" id="tab-structure" aria-controls="panel-structure" aria-selected="false" data-tab="structure">Structure</button>
    </div>
    <div class="panel" id="panel-board" role="tabpanel" aria-labelledby="tab-board" data-panel="board">
      ${renderBoard(d)}
    </div>
    <div class="panel" id="panel-structure" role="tabpanel" aria-labelledby="tab-structure" data-panel="structure" hidden>
      ${renderStructure()}
    </div>
  </div>
  <script>
    (function () {
      var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-tab]'));
      var panels = Array.prototype.slice.call(document.querySelectorAll('[data-panel]'));
      function show(id) {
        var next = id === 'structure' ? 'structure' : 'board';
        tabs.forEach(function (tab) {
          var on = tab.getAttribute('data-tab') === next;
          tab.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panels.forEach(function (panel) {
          panel.hidden = panel.getAttribute('data-panel') !== next;
        });
        document.body.classList.toggle('tab-structure', next === 'structure');
        document.title = (next === 'structure' ? 'Structure' : ${JSON.stringify(d.title || 'Product Board')}) + ' — The Rainy Day Company';
      }
      function fromHash() {
        show((location.hash || '#board').replace('#', ''));
      }
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          var id = tab.getAttribute('data-tab');
          if (location.hash.replace('#', '') !== id) location.hash = id;
          else show(id);
        });
      });
      window.addEventListener('hashchange', fromHash);
      fromHash();
    })();
  </script>
</body>
</html>`;
}
