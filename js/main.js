/* ── site config ─────────────────────────────────────────────
   Fill in CONTRACT_ADDRESS (and X_URL / TELEGRAM_URL) when ready.
   Everything else is built from it. While CONTRACT_ADDRESS is empty
   the site shows "CA coming soon" and the buy / chart / explorer
   buttons and live stats wait for launch. Empty social URL = hidden. */
const TOKEN_NAME = 'Quantum Pepe';
const TICKER = '$QEPE';
const CHAIN = 'Ethereum Mainnet';
const CONTRACT_ADDRESS = '';              // <- paste the Ethereum CA here (0x...)
const X_URL = '';                         // e.g. 'https://x.com/yourhandle'  (empty = hidden)
const TELEGRAM_URL = '';                  // e.g. 'https://t.me/yourgroup'    (empty = hidden)

const BUY_URL      = CONTRACT_ADDRESS ? 'https://app.uniswap.org/swap?chain=ethereum&inputCurrency=ETH&outputCurrency=' + CONTRACT_ADDRESS : '';
const CHART_URL    = CONTRACT_ADDRESS ? 'https://dexscreener.com/ethereum/' + CONTRACT_ADDRESS : '';
const EXPLORER_URL = CONTRACT_ADDRESS ? 'https://etherscan.io/token/' + CONTRACT_ADDRESS : '';
const STATS_API    = CONTRACT_ADDRESS ? 'https://api.dexscreener.com/tokens/v1/ethereum/' + CONTRACT_ADDRESS : '';

const TAPE_TOP = ['Alive. Dead. Both.', TICKER, 'Quantum Pepe', 'Dead or alive? Observe to find out', 'Ethereum', TICKER, 'Do not open the box'];
const TAPE_MID = ['Quantum Pepe', '$QEPE', 'Superposition', 'Alive + Dead', 'Observe', 'Schr\u00f6dinger\'s frog'];

/* ── helpers ─────────────────────────────────────────────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isStatic = new URLSearchParams(location.search).has('static');
if (isStatic) document.documentElement.classList.add('static');
const calm = reduce || isStatic;

/* ── config -> DOM ───────────────────────────────────────── */
function soon(a) {
  a.removeAttribute('href'); a.removeAttribute('target');
  a.classList.add('is-soon'); a.setAttribute('aria-disabled', 'true');
  a.hidden = false;
  const lbl = $('.lbl', a);
  if (lbl) lbl.dataset.orig = lbl.dataset.orig || lbl.textContent;
  if (lbl) lbl.textContent = 'Coming soon';
  else if (a.classList.contains('comm-card')) { const s = $('span', a); if (s) s.textContent = 'Coming soon'; }
  a.addEventListener('click', (e) => e.preventDefault());
}
function setLink(a, url) {
  if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false; }
  else soon(a);
}
function applyConfig() {
  const hasCA = !!CONTRACT_ADDRESS;
  $$('[data-token]').forEach((e) => (e.textContent = TOKEN_NAME));
  $$('[data-ticker]').forEach((e) => (e.textContent = TICKER));
  $$('[data-ca]').forEach((e) => (e.textContent = hasCA ? CONTRACT_ADDRESS : 'CA coming soon'));
  $$('[data-ca-tag]').forEach((e) => { e.textContent = hasCA ? 'CA' : 'TBA'; e.classList.toggle('ok', hasCA); });
  $$('.ca-box').forEach((b) => b.classList.toggle('is-empty', !hasCA));
  $$('[data-copy]').forEach((b) => (b.disabled = !hasCA));
  $$('[data-status]').forEach((e) => (e.textContent = hasCA ? 'CA live' : 'CA coming soon'));
  $$('[data-buy]').forEach((a) => setLink(a, BUY_URL));
  $$('[data-chart]').forEach((a) => setLink(a, CHART_URL));
  $$('[data-explorer]').forEach((a) => setLink(a, EXPLORER_URL));
  // socials: removed entirely when empty
  $$('[data-x]').forEach((a) => { if (X_URL) { a.href = X_URL; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false; } else a.hidden = true; });
  $$('[data-tg]').forEach((a) => { if (TELEGRAM_URL) { a.href = TELEGRAM_URL; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false; } else a.hidden = true; });
  const se = $('#socEmpty'); if (se) se.hidden = !!(X_URL || TELEGRAM_URL);
}

/* ── copy CA ─────────────────────────────────────────────── */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
}
function copyCA(btn) {
  if (!CONTRACT_ADDRESS) return;
  const done = () => {
    const label = $('.copy-label', btn);
    if (label) label.textContent = 'Copied!';
    toast('Contract address copied');
    setTimeout(() => { if (label) label.textContent = 'Copy'; }, 1800);
  };
  const fallback = () => {
    const t = document.createElement('textarea');
    t.value = CONTRACT_ADDRESS; t.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
    t.remove();
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(CONTRACT_ADDRESS).then(done, fallback);
  else fallback();
}

/* ── tickers ─────────────────────────────────────────────── */
function buildTape(el, items) {
  if (!el) return;
  const html = items.map((t) => '<span class="t-item">' + t + '</span><svg class="t-star" aria-hidden="true"><use href="#i-eth-diamond"/></svg>').join('');
  el.innerHTML = '<div class="ticker-track">' + html + html + html + html + '</div>';
}

/* ── live stats (Dexscreener, Ethereum) ──────────────────── */
const fmtUsd = (n) => {
  if (n == null || isNaN(n)) return '\u2014';
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + n.toFixed(0);
};
const fmtPrice = (n) => {
  n = Number(n);
  if (!n || isNaN(n)) return '\u2014';
  if (n >= 1) return '$' + n.toFixed(2);
  if (n >= 0.01) return '$' + n.toFixed(4);
  const zeros = Math.floor(-Math.log10(n));
  const digits = n.toFixed(Math.min(zeros + 4, 18)).replace(/^0\.0*/, '').slice(0, 4);
  return zeros > 3 ? '$0.0(' + zeros + ')' + digits : '$' + n.toFixed(zeros + 4);
};
const STATS_REFRESH_MS = 30000;
let statsBusy = false;
function markUpdated() {
  const el = $('#stUpdated'); if (!el) return;
  el.textContent = 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
async function loadStats() {
  if (!STATS_API || statsBusy) return;
  statsBusy = true;
  try {
    const r = await fetch(STATS_API + '?t=' + Date.now(), { cache: 'no-store' });
    let pairs = await r.json();
    if (!Array.isArray(pairs) || !pairs.length) { $('#stState').textContent = 'Waiting for first pool'; return; }
    const eth = pairs.filter((p) => p.chainId === 'ethereum');
    if (eth.length) pairs = eth;
    pairs.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
    const p = pairs[0];
    $('#stPrice').textContent = fmtPrice(p.priceUsd);
    $('#stMcap').textContent = fmtUsd(p.marketCap ?? p.fdv);
    $('#stLiq').textContent = fmtUsd(p.liquidity?.usd);
    $('#stVol').textContent = fmtUsd(p.volume?.h24);
    $$('[data-live]').forEach((e) => e.classList.add('live'));
    const s = $('#stState'); s.textContent = 'Live';
    $('.live-pill').classList.add('is-live');
    markUpdated();
  } catch (e) { /* keep last good numbers */ }
  finally { statsBusy = false; }
}
function startStatsRefresh() {
  if (!STATS_API) return; // "Starts after launch" / "Waiting for CA" stay shown
  $('#stState').textContent = 'Connecting\u2026';
  $('#stUpdated').textContent = 'Not updated yet';
  $('#stNote').firstChild.textContent = 'Live numbers from Dexscreener, refreshed every 30 seconds. Meme tokens are extremely volatile. ';
  loadStats();
  setInterval(() => { if (!document.hidden) loadStats(); }, STATS_REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadStats(); });
}

/* ── Schrodinger box: superposition <-> observed ─────────── */
let resetTimer = null, pinned = false;
function setBox(state) {
  const box = $('#qbox'); if (!box) return;
  box.classList.remove('st-super', 'st-alive', 'st-dead');
  box.classList.add('st-' + state);
  box.classList.toggle('is-obs', state !== 'super');
  $('#stateTxt').textContent = state === 'alive' ? 'OBSERVED: ALIVE' : state === 'dead' ? 'OBSERVED: DEAD' : 'UNOBSERVED: ALIVE + DEAD';
}
function observe(sticky) {
  clearTimeout(resetTimer);
  setBox(Math.random() < 0.5 ? 'alive' : 'dead');
  if (sticky) { pinned = true; resetTimer = setTimeout(() => { pinned = false; setBox('super'); }, 3200); }
}
function schrodinger() {
  const box = $('#qbox'); if (!box) return;
  setBox('super');
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (fine) {
    box.addEventListener('mouseenter', () => { if (!pinned) { clearTimeout(resetTimer); setBox(Math.random() < 0.5 ? 'alive' : 'dead'); } });
    box.addEventListener('mouseleave', () => { if (!pinned) resetTimer = setTimeout(() => setBox('super'), 250); });
  }
  // click on the box is handled by the shared [data-observe] buttons
  $$('[data-observe]').forEach((b) => b.addEventListener('click', () => observe(true)));
}

/* ── reveal on scroll ────────────────────────────────────── */
function reveal() {
  const els = $$('.reveal');
  if (calm || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  els.forEach((e) => io.observe(e));
}

/* ── mobile nav ──────────────────────────────────────────── */
function nav() {
  const b = $('#navBtn'), m = $('#navMenu');
  b.addEventListener('click', () => { const o = m.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
  $$('a', m).forEach((a) => a.addEventListener('click', () => { m.classList.remove('open'); b.setAttribute('aria-expanded', false); }));
}

document.addEventListener('DOMContentLoaded', () => {
  applyConfig();
  buildTape($('#tapeTop'), TAPE_TOP); buildTape($('#tapeMid'), TAPE_MID);
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => copyCA(b)));
  $('#year').textContent = new Date().getFullYear();
  nav(); reveal(); schrodinger(); startStatsRefresh();
});
