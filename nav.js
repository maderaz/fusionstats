// Shared site navigation, on every page that loads this script.
// Desktop: a fixed sidebar on the left. Phone and tablet (900px and under): the
// logo at the top, which scrolls away with the page, and a tab bar fixed at the
// bottom with the key pages and More; More opens a sheet with everything else
// and the theme switch.
// Replaces the old per-page <nav class="top-nav"> block. Loaded synchronously
// from <head> so the old nav doesn't flash before being hidden.
//
// To add this nav to a page: <script src="/nav.js"></script> in <head>.

(function () {
  // The pages, in four groups: the key pages, the finances, the insights
  // that support them, and tools. A group's label is its heading; the key
  // pages need none.
  // A page's short name is its tile's on the narrowest phones, where the full
  // one won't fit on a line; a long name's (long: true) from 370px down.
  // A folding group starts closed and remembers being opened; on one of its
  // own pages it is open, so the current page always shows.
  const GROUPS = [
    { pages: [
      { href: '/',                      label: 'Key Metrics',    icon: 'home' },
      { href: '/stocks',                label: 'Stocks',         icon: 'stocks', badge: 'New',
        sub: [{ href: '/stocks/aave-v4', label: 'Aave V4 Data', icon: 'aave' }] },
      { href: '/explorer',              label: 'Explorer',       icon: 'explorer' },
    ] },
    { label: 'Finances', pages: [
      { href: '/finances/dao',          label: 'DAO Earnings',     icon: 'dao', short: 'DAO' },
      { href: '/finances/curator',      label: 'Curator Earnings', icon: 'curator', short: 'Curators', long: true },
    ] },
    { label: 'Insights', folds: true, pages: [
      { href: '/protocol-tvl',          label: 'Protocol TVL',   icon: 'growth', short: 'TVL' },
      { href: '/switchers',             label: 'Switchers',      icon: 'switchers' },
      { href: '/dust',                  label: 'Dust Tracker',   icon: 'dust' },
      { href: '/dominance',             label: 'Dominance',      icon: 'dominance' },
    ] },
    { label: 'Tools', folds: true, pages: [
      // TVL, Address, Rebalance Docs, Logs, Video and Socials are out of the
      // menu; their pages still answer at their addresses.
      { href: '/monitor',               label: 'Monitor',        icon: 'monitor' },
      { href: '/spark',                 label: 'Spark',          icon: 'spark' },
    ] },
    // A page per curator, made for their own comms: what their vaults hold
    // and draw, each chart ready to download.
    { label: 'Curator Area', pages: [
      { href: '/curators/tau',          label: 'TAU Labs',       icon: '/icons/operators/tau.png' },
    ] },
    // Concepts: pages drawn to try an idea, not part of the stats.
    // end: drawn at the foot of the side menu, just above the theme switch.
    { label: 'Demo', end: true, pages: [
      { href: '/demo/homepage',         label: 'Homepage',       icon: 'concept' },
      { href: '/demo/fuses',            label: 'Fuses',          icon: 'fuses' },
      { href: '/demo/news',             label: 'News',           icon: 'news' },
      { href: '/demo/contact',          label: 'Talk to Us',     icon: 'contact' },
    ] },
  ];

  // One icon per page, drawn for it: a 16px grid, 1.5px strokes, round ends.
  // The part marked "a" lights up in the accent colour on hover; the whole
  // icon does on the current page. "f" parts are filled, not stroked.
  const ICONS = {
    // The house of it all: where every figure starts, its door the accent.
    home: '<path d="M2.5 7.25L8 2.75l5.5 4.5"/><path d="M3.75 6.25v6.5c0 .69.56 1.25 1.25 1.25h6c.69 0 1.25-.56 1.25-1.25v-6.5"/><path class="a" d="M6.5 14v-3.25a1.5 1.5 0 0 1 3 0V14"/>',
    // A lens over a vault: one looked at closely.
    explorer: '<circle cx="6.75" cy="6.75" r="4.75"/><path class="a" d="M10.25 10.25L14 14"/><rect class="a f" x="5" y="5" width="3.5" height="3.5" rx=".9"/>',
    // Candles: hollow up, filled down.
    stocks: '<path d="M3.25 3.5v1.75M3.25 10.75v2.25"/><rect x="1.75" y="5.25" width="3" height="5.5" rx=".75"/><path class="a" d="M8 2v2M8 9v2.75"/><rect class="a f" x="6.5" y="4" width="3" height="5" rx=".75"/><path d="M12.75 5.5v2.25M12.75 12.25V14"/><rect x="11.25" y="7.75" width="3" height="4.5" rx=".75"/>',
    // A safe: dial, handle, feet.
    vaults: '<rect x="2" y="2.25" width="12" height="10.5" rx="2.5"/><path d="M4.5 12.75v1.5M11.5 12.75v1.5M11.25 6.25v2.5"/><circle cx="7" cy="7.5" r="2.4"/><circle class="a f" cx="7" cy="7.5" r=".9"/>',
    // Capital leaving one vault for another.
    switchers: '<rect x="1.75" y="9.75" width="4.5" height="4.5" rx="1.25"/><rect class="a" x="9.75" y="1.75" width="4.5" height="4.5" rx="1.25"/><path d="M4 9.75C4 6.4 5.6 4 8.75 4"/><path d="M7 2.25L8.75 4 7 5.75"/>',
    // Specks settling on the floor.
    dust: '<path d="M2 14h12"/><g class="a f"><circle cx="4.25" cy="11.5" r="1.5"/><circle cx="8" cy="11.9" r="1.1"/><circle cx="11.5" cy="12.15" r=".85"/><circle cx="6.25" cy="7.25" r=".8"/><circle cx="10" cy="5.6" r=".65"/><circle cx="12.75" cy="8.6" r=".55"/><circle cx="8.1" cy="3.1" r=".5"/></g>',
    // One share of the ring dominates.
    dominance: '<path class="dim" d="M3.07 9.8A5.25 5.25 0 0 1 8 2.75" stroke-width="2.25" stroke-linecap="butt"/><path class="a" d="M8 2.75a5.25 5.25 0 1 1-4.93 7.05" stroke-width="2.25" stroke-linecap="butt"/>',
    // The advertised rate (dashed) against the realised share price.
    monitor: '<path class="dim2" d="M2 7.25L14 3" stroke-dasharray="2 2.4"/><path class="a" d="M2 12.75c2.4-.2 3.6-2.9 5.6-3.1 2-.2 3.3-1.2 6.4-3.4"/>',
    // Everything held, climbing since the first deposit.
    growth: '<path d="M2 14h12"/><path class="a f soft" d="M2 11.5l3.5-3 3 1.75L14 4.5V14H2z"/><path class="a" d="M2 11.5l3.5-3 3 1.75L14 4.5"/>',
    // How full the vessel is.
    tvl: '<path class="a f soft" d="M3 8.9c1.6-.9 3.2.9 5 0s3.4-.9 5 0V11.5a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 3 11.5z"/><path class="a" d="M3 8.9c1.6-.9 3.2.9 5 0s3.4-.9 5 0"/><rect x="3" y="2" width="10" height="12" rx="2.5"/>',
    // 0x…
    address: '<ellipse cx="5.25" cy="8.25" rx="2.5" ry="3.75"/><path class="a" d="M9.25 6.75l3.75 5.25M13 6.75L9.25 12"/>',
    // Looped stETH: one position stacked on another.
    // A page in a browser window, its hero block the accent: a site drafted.
    concept: '<rect x="1.75" y="2.25" width="12.5" height="11.5" rx="2"/><path d="M1.75 5.25h12.5"/><rect class="a f" x="4" y="7.25" width="8" height="2.5" rx=".75"/><path d="M4 11.75h4.5"/>',
    // Four blocks, one being added: connectors snapped onto a vault.
    fuses: '<rect x="2" y="2" width="5" height="5" rx="1.25"/><rect x="9" y="2" width="5" height="5" rx="1.25"/><rect x="2" y="9" width="5" height="5" rx="1.25"/><path class="a" d="M11.5 9v5M9 11.5h5"/>',
    // A speech bubble, its words the accent.
    contact: '<path d="M2.5 4.25c0-.97.78-1.75 1.75-1.75h7.5c.97 0 1.75.78 1.75 1.75v5c0 .97-.78 1.75-1.75 1.75H7l-3 2.5V11h.25"/><path class="a" d="M5.5 5.75h5M5.5 8h3"/>',
    // A page of news: a picture and its lines, the picture the accent.
    news: '<rect x="2" y="2.75" width="12" height="10.5" rx="2"/><rect class="a f" x="4.25" y="5" width="3.5" height="3" rx=".6"/><path d="M9.75 5.5h2M9.75 7.75h2M4.25 10.5h7.5"/>',
    spark: '<path d="M8.49 6.07L6.5 3 3.75 7.25 6.5 11.5l1.02-1.57"/><path class="a" d="M9.5 4.5l2.75 4.25L9.5 13l-2.75-4.25zM6.75 8.75L9.5 10l2.75-1.25"/>',
    // The method behind rebalances.
    docs: '<path d="M9.25 1.75H5A1.5 1.5 0 0 0 3.5 3.25v9.5A1.5 1.5 0 0 0 5 14.25h6a1.5 1.5 0 0 0 1.5-1.5V5zM9.25 1.75V5h3.25"/><path class="a" d="M5.9 7.5h4.2M8.6 6l1.5 1.5L8.6 9"/><path d="M10.1 11H5.9M7.4 9.5L5.9 11l1.5 1.5"/>',
    // Run history, newest on top.
    logs: '<path d="M4 3.75v8.5M7.5 3.75h6M7.5 8h4.25M7.5 12.25h5.25"/><circle class="a f" cx="4" cy="3.75" r="1.6"/><circle class="f" cx="4" cy="8" r="1.25"/><circle class="f" cx="4" cy="12.25" r="1.25"/>',
    // A frame and its keyframe timeline.
    video: '<rect x="2" y="2" width="12" height="8.5" rx="2"/><path class="f" d="M6.9 4.6l2.9 1.65-2.9 1.65z"/><path d="M2 13.5h12"/><path class="a f" d="M10 11.85l1.65 1.65L10 15.15 8.35 13.5z"/>',
    // A post: avatar, name, media.
    socials: '<rect x="2" y="2" width="12" height="12" rx="2.75"/><circle class="a f" cx="5.25" cy="5.25" r="1.25"/><path d="M8 5.25h3.25"/><rect class="a f soft2" x="4.25" y="8" width="7.5" height="3.75" rx="1.1"/>',
    // A treasury: its pediment, columns and floor.
    dao: '<path class="a" d="M2 6.25L8 2.5l6 3.75z"/><path d="M4 8.5v3.5M8 8.5v3.5M12 8.5v3.5M2.25 14h11.5"/>',
    // The one who runs the vault, and the fee they keep.
    curator: '<circle cx="6" cy="4.75" r="2.25"/><path d="M1.75 13.75c.45-2.6 2.1-4 4.25-4 .9 0 1.7.24 2.4.7"/><circle class="a" cx="11.75" cy="11" r="2.75"/><path class="a" d="M11.75 9.9v2.2"/>',
    // Aave's mark (icons/aave logo eyes.svg), its eyes the accent.
    aave: '<g transform="matrix(.0471 0 0 .0471 .75 4.2)"><path class="f" d="M153.878 0C68.885 0-.022 70.22 0 156.814h39.31c0-64.895 50.888-117.51 114.568-117.51s114.567 52.615 114.567 117.51h39.311C307.77 70.22 238.863 0 153.878 0z"/>'
      + '<path class="a f" d="M118.034 160.112c17.064-2.771 28.651-18.851 25.882-35.914-2.77-17.065-18.85-28.653-35.913-25.883-17.065 2.77-28.653 18.849-25.883 35.914 2.77 17.064 18.849 28.651 35.914 25.883zm81.815 0c17.064-2.771 28.652-18.851 25.881-35.914-2.768-17.065-18.848-28.653-35.912-25.883-17.064 2.77-28.653 18.849-25.883 35.914 2.771 17.064 18.849 28.651 35.914 25.883z"/></g>',
    // Everything else, four tiles.
    more: '<rect x="2" y="2" width="5" height="5" rx="1.5"/><rect class="a" x="9" y="2" width="5" height="5" rx="1.5"/><rect x="2" y="9" width="5" height="5" rx="1.5"/><rect x="9" y="9" width="5" height="5" rx="1.5"/>',
  };
  // A page's icon is one of ICONS, or a path to an image (a curator's logo).
  const icon = (name) => (String(name).startsWith('/')
    ? `<img class="fnav-ic fnav-img" src="${name}" alt="" width="16" height="16" decoding="async">`
    : `<svg class="fnav-ic" viewBox="0 0 16 16" aria-hidden="true">${ICONS[name] || ''}</svg>`);

  const path = (location.pathname.replace(/\/$/, '') || '/');
  const isActive = (href) => {
    if (href === '/') return path === '/' || path === '/index.html';
    return path === href || path.startsWith(href + '/');
  };

  // ---- Theme: one choice for the whole site ----------------------------------
  // The sidebar's switch is the site's only theme control. The choice lives
  // under one key. Pages used to keep their own — Stocks a second key, the older
  // pages a third — so those are read once when this one is not set yet.
  // A page with no dark styles says so with
  //   <meta name="fusion-theme" content="light-only">
  // ahead of this script: it stays light, and the switch is not offered there.
  // The ground is the logo's own hue (#8429FF, 266°), dark enough that the
  // mark keeps standing out on it (about 3:1).
  // Purple, the flagship's colour and the default, is dark mode on a purple ground: the page
  // keeps every dark rule (data-theme="dark") and data-palette="purple"
  // repaints the tokens. Charts are told 'dark', with the palette beside it.
  const THEME_KEY = 'fusionstats_theme';
  const lightOnly = !!document.querySelector('meta[name="fusion-theme"][content="light-only"]');
  const PURPLE = `:root[data-theme="dark"][data-palette="purple"] {
    --bg: #2C0C55; --bg-subtle: #351363; --bg-hover: #3D186D; --dots: rgba(255, 255, 255, 0.09);
    --line: #4C247F; --line-strong: #5D3097;
    --text: #FFFFFF; --text-2: #E2CDFE; --text-3: #B794E6;
    --accent: #D7B8FF; --accent-bg: rgba(255, 255, 255, 0.13);
    --pos: #5EE89A; --pos-bar: #4ADE80; --pos-soft: rgba(74, 222, 128, 0.18);
    --neg: #FF8A8A; --neg-bar: #FF6B6B; --neg-soft: rgba(255, 107, 107, 0.18);
    --amber: #FCD34D; --amber-soft: rgba(252, 211, 77, 0.16);
    --tip-bg: #FFFFFF; --tip-fg: #2C0C55; --tint-strong: rgba(255, 255, 255, 0.16);
    --accent-end: #C9B0FF; --accent-light: #EDE4FF;
    --chart-1: #5EEAD4; --chart-2: #FDE047; --chart-3: #F9A8D4; --chart-4: #7DD3FC; --chart-5: #FDBA74;
  }`;
  (() => { const st = document.createElement('style'); st.id = 'fusion-palette'; st.textContent = PURPLE; document.head.appendChild(st); })();
  function storedTheme() {
    try {
      const v = localStorage.getItem(THEME_KEY);
      if (v === 'dark' || v === 'light' || v === 'purple') return v;
      if (v === '') return 'light';                 // how Activity and its siblings wrote light
      const old = localStorage.getItem('theme') || localStorage.getItem('fusionstats_stocks_theme');
      if (old === 'dark' || old === 'light') return old;
    } catch (e) {}
    // No choice made yet: purple, the site's own colour, is the default.
    return 'purple';
  }
  // Pages that draw in theme colours (charts) listen for 'fusion:theme'.
  let chosen = 'purple';
  function applyTheme(t) {
    chosen = lightOnly ? 'light' : t;
    const root = document.documentElement, dark = chosen !== 'light';
    if (dark) root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    if (chosen === 'purple') root.setAttribute('data-palette', 'purple');
    else root.removeAttribute('data-palette');
    window.dispatchEvent(new CustomEvent('fusion:theme', { detail: { theme: dark ? 'dark' : 'light', palette: chosen } }));
  }
  applyTheme(storedTheme());
  window.FusionTheme = {
    get: () => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'),
    choice: () => chosen,   // light, dark or purple
  };

  const SIDEBAR_W = 220;
  const TOPBAR_H = 56;
  const TABBAR_H = 58;
  // Notched phones: the bars keep clear of the notch and the home indicator
  // (with viewport-fit=cover, set below).
  const INSET_L = 'env(safe-area-inset-left, 0px)';
  const INSET_R = 'env(safe-area-inset-right, 0px)';
  const INSET_B = 'env(safe-area-inset-bottom, 0px)';

  // The Fusion atomic mark (as in /video/fusion-mark.svg), drawn inline so it
  // is there with the first paint, then the word.
  const MARK = '<svg class="fnav-mark" viewBox="0 0 73 73" aria-hidden="true"><path fill="#8429FF" d="M72.9745 36.4854C72.9745 28.9218 65.2566 22.5 53.6982 19.2763C50.4708 7.71785 44.0491 0 36.4854 0C28.9218 0 22.5 7.71785 19.2763 19.2763C7.71785 22.5037 0 28.9254 0 36.4854C0 44.0454 7.71785 50.4708 19.2763 53.6982C22.5037 65.2566 28.9254 72.9745 36.4854 72.9745C44.0454 72.9745 50.4708 65.2566 53.6982 53.6982C65.2566 50.4708 72.9745 44.0491 72.9745 36.4854ZM26.8656 13.6513C29.5533 8.24658 33.0597 5.14769 36.4744 5.14769C39.889 5.14769 43.4065 8.24658 46.0832 13.6513C46.7734 15.0575 47.3756 16.5042 47.8859 17.9875C40.3223 16.7318 32.6008 16.7318 25.0371 17.9875C25.5475 16.5042 26.1643 15.0759 26.8546 13.6696L26.8656 13.6513ZM50.7792 36.5038C50.7829 39.8156 50.5112 43.1054 50.0008 46.3769L26.5939 22.9553C29.8654 22.4449 33.1736 22.1916 36.4854 22.1989C40.84 22.1842 45.1836 22.6285 49.4464 23.5281C50.346 27.7909 50.7902 32.0978 50.7756 36.4524M22.1953 36.4634C22.1916 33.1515 22.4486 29.8691 22.9553 26.5939L46.3769 50.0192C43.1054 50.5296 39.7973 50.7829 36.4854 50.7756C32.1308 50.7902 27.7872 50.3423 23.5244 49.4464C22.6248 45.1836 22.1806 40.84 22.1953 36.4854V36.4634ZM13.6549 46.0942C8.25025 43.4065 5.15136 39.9001 5.15136 36.4854C5.15136 33.0708 8.25392 29.5533 13.6549 26.8766C15.0612 26.1864 16.5078 25.5842 17.9912 25.0739C16.7355 32.6375 16.7355 40.359 17.9912 47.9227C16.5078 47.4123 15.0832 46.7991 13.677 46.1052L13.6549 46.0942ZM46.1162 59.3342C43.4285 64.7389 39.9221 67.8378 36.5074 67.8378C33.0928 67.8378 29.5753 64.7353 26.8987 59.3342C26.2084 57.928 25.6062 56.4813 25.0959 54.998C28.8704 55.6295 32.6889 55.9453 36.5185 55.9379C40.3443 55.9453 44.1665 55.6295 47.941 54.998C47.4307 56.4813 46.8212 57.9096 46.1309 59.3159L46.1199 59.3342H46.1162ZM59.3379 46.1089C57.9316 46.7991 56.4924 47.416 55.009 47.9227C55.6442 44.1482 55.9563 40.3297 55.9489 36.5001C55.9563 32.6742 55.6405 28.852 55.009 25.0775C56.4924 25.5842 57.939 26.1864 59.3452 26.8803C64.7499 29.568 67.8488 33.0744 67.8488 36.4891C67.8488 39.9037 64.7499 43.4212 59.3452 46.0978H59.3379V46.1089Z"/></svg>';
  const LOGO = `${MARK}<span class="fnav-word">Ecosystem</span>`;

  const css = `
    nav.top-nav { display: none !important; }      /* hide legacy per-page nav */
    #fnav-root { --fnav-font: Geist, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; }
    body { margin: 0; }
    /* Zero everywhere but a notched phone on its side: there the page keeps
       clear of the notch. On <html>, as pages set their own body padding. */
    html { padding-left: ${INSET_L}; padding-right: ${INSET_R}; }
    @media (min-width: 901px) {
      body { padding-left: ${SIDEBAR_W}px; }
      .fnav-topbar, .fnav-tabbar, .fnav-sheet, .fnav-sheet-scrim { display: none !important; }
    }
    .fnav-sidebar {
      position: fixed; left: 0; top: 0; bottom: 0;
      width: calc(${SIDEBAR_W}px + ${INSET_L});
      padding: 1rem 0 1rem ${INSET_L};
      box-sizing: border-box;
      background: var(--surface, #ffffff);
      border-right: 1px solid var(--stroke, #e5e5e5);
      box-shadow: 0 0 24px rgba(0,0,0,0.04);
      display: flex; flex-direction: column;
      z-index: 100;
      overflow-y: auto;
    }
    .fnav-brand {
      display: flex; align-items: center; gap: 9px;
      padding: 0.2rem 20px 1.25rem;
      color: #000;
      text-decoration: none;
    }
    .fnav-mark { display: block; flex-shrink: 0; width: 24px; height: 24px; }
    /* "Ecosystem" in full black; white on dark. */
    .fnav-word {
      font: 600 17px/1 var(--fnav-font);
      letter-spacing: -0.03em;
      color: #000;
      white-space: nowrap;
    }
    [data-theme="dark"] .fnav-brand, [data-theme="dark"] .fnav-word { color: #fff; }
    /* Links in groups: the key pages first, then Insights and Tools under a
       quiet heading each. */
    .fnav-links { flex: 1 0 auto; display: flex; flex-direction: column; gap: 20px; padding: 0 10px 16px; }
    /* A group marked end (Demo) sits at the foot, over the theme switch. */
    .fnav-links .fnav-end { margin-top: auto; }
    .fnav-group { display: flex; flex-direction: column; gap: 1px; }
    .fnav-group-label {
      padding: 0 10px 6px;
      font: 500 11.5px/1.2 var(--fnav-font);
      letter-spacing: 0.01em;
      color: var(--text-secondary, #9BA3AF);
    }
    .fnav-links a {
      display: flex; align-items: center; gap: 10px;
      height: 34px; padding: 0 10px;
      border-radius: 8px;
      font: 500 13.5px/1 var(--fnav-font);
      letter-spacing: -0.005em;
      color: var(--text-body, #70747A);
      text-decoration: none;
      transition: background 0.12s, color 0.12s;
    }
    .fnav-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .fnav-links a:hover { color: var(--text, #000); background: var(--bg-hover, var(--bg-alt, rgba(127, 127, 127, 0.08))); }
    .fnav-links a.active { color: var(--accent, #8429FF); background: var(--accent-bg, rgba(132, 41, 255, 0.08)); font-weight: 600; }
    .fnav-links a:focus-visible { outline: 2px solid var(--accent, #8429FF); outline-offset: -2px; }
    /* Icons: muted at rest; on hover the part marked "a" takes the accent;
       on the current page the whole icon does. */
    .fnav-ic {
      width: 16px; height: 16px; flex-shrink: 0; overflow: visible;
      fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round;
      color: var(--text-secondary, #9BA3AF);
      transition: color 0.12s;
    }
    .fnav-ic .f { fill: currentColor; stroke: none; }
    .fnav-img { border-radius: 4px; object-fit: cover; }
    .fnav-ic .a { transition: color 0.12s; }
    .fnav-ic .soft { opacity: 0.22; }
    .fnav-ic .soft2 { opacity: 0.4; }
    .fnav-ic .dim { opacity: 0.3; }
    .fnav-ic .dim2 { opacity: 0.55; }
    .fnav-links a:hover .fnav-ic { color: var(--text-body, #70747A); }
    .fnav-links a:hover .fnav-ic .a,
    .fnav-links a.active .fnav-ic,
    .fnav-links a.active .fnav-ic .a { color: var(--accent, #8429FF); }
    /* Scroll bars, every page and every box: a thin rounded thumb in the
       theme's muted text colour, no track and no arrows. */
    ::-webkit-scrollbar { width: 10px; height: 10px; background: transparent; }
    ::-webkit-scrollbar-track, ::-webkit-scrollbar-corner { background: transparent; }
    ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
    ::-webkit-scrollbar-thumb {
      background: color-mix(in srgb, var(--text-3, #9A9AA6) 45%, transparent);
      border: 3px solid transparent; border-radius: 10px; background-clip: padding-box;
    }
    ::-webkit-scrollbar-thumb:hover { background-color: var(--text-3, #9A9AA6); }
    @supports not selector(::-webkit-scrollbar) {
      * { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--text-3, #9A9AA6) 45%, transparent) transparent; }
    }
    /* A folding group: its heading opens and closes it. */
    .fnav-fold-toggle {
      display: flex; align-items: center; gap: 4px;
      width: 100%; margin: -4px 0 0; padding-top: 4px;
      border: 0; border-radius: 6px; background: none;
      text-align: left; cursor: pointer;
      transition: color 0.12s;
    }
    .fnav-fold-toggle:hover { color: var(--text-body, #70747A); }
    .fnav-fold-toggle:focus-visible { outline: 2px solid var(--accent, #8429FF); outline-offset: 0; }
    .fnav-chev {
      width: 12px; height: 12px; flex-shrink: 0;
      fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round;
      transition: transform 0.2s ease;
    }
    .fnav-fold.collapsed .fnav-chev { transform: rotate(-90deg); }
    .fnav-fold-body { display: grid; grid-template-rows: 1fr; transition: grid-template-rows 0.22s ease; }
    .fnav-fold-body > div { display: flex; flex-direction: column; gap: 1px; min-height: 0; overflow: hidden; }
    .fnav-fold.collapsed .fnav-fold-body { grid-template-rows: 0fr; }
    /* Closed links leave the tab order once the fold has shut. */
    .fnav-fold.collapsed .fnav-fold-body > div { visibility: hidden; transition: visibility 0s 0.22s; }
    /* Theme switch, at the foot of the sidebar and of the More sheet:
       Activity's segmented control. */
    .fnav-foot { margin-top: auto; padding: 18px 20px 6px; }
    .fnav-theme {
      display: flex; padding: 3px;
      border: 1px solid var(--stroke, #e5e5e5); border-radius: 11px;
      background: var(--bg-alt, var(--bg-subtle, rgba(127, 127, 127, 0.06)));
    }
    .fnav-theme button {
      flex: 1;
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      height: 30px; padding: 0 8px;
      border: none; border-radius: 8px;
      background: transparent;
      color: var(--text-body, #70747A);
      font: 500 12.5px var(--fnav-font);
      cursor: pointer;
      transition: color 0.15s, background 0.15s, box-shadow 0.15s;
    }
    .fnav-theme button svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
    /* Three choices in the sidebar's 220px: words only there; the More sheet
       has room for the icons too. */
    .fnav-foot:not(.fnav-sheet .fnav-foot) .fnav-theme button svg { display: none; }
    .fnav-theme button:hover { color: var(--text, #000); }
    .fnav-theme button[aria-pressed="true"] {
      background: var(--surface, #fff);
      color: var(--text, #000);
      box-shadow: 0 1px 2px rgba(16, 16, 24, 0.08), 0 0 0 1px var(--stroke, #e5e5e5);
    }
    .fnav-theme button:focus-visible { outline: 2px solid var(--accent, #8429FF); outline-offset: 1px; }
    .fnav-badge {
      margin-left: -4px;
      padding: 2px 6px;
      border-radius: 999px;
      background: var(--accent-bg, rgba(132, 41, 255, 0.10));
      color: var(--accent, #8429FF);
      font: 600 10px/1.3 var(--fnav-font);
      letter-spacing: 0.02em;
    }
    /* A page with pages under it: a mini chevron at the row's end opens
       them, indented under its label on a hairline. */
    .fnav-item { position: relative; display: flex; flex-direction: column; }
    .fnav-item > a { padding-right: 34px; }
    .fnav-sub-toggle {
      position: absolute; top: 5px; right: 4px;
      display: inline-flex; align-items: center; justify-content: center;
      width: 24px; height: 24px; padding: 0;
      border: 0; border-radius: 6px; background: none;
      color: var(--text-secondary, #9BA3AF);
      cursor: pointer;
      transition: background 0.12s, color 0.12s;
    }
    .fnav-sub-toggle:hover { color: var(--text, #000); background: var(--bg-hover, var(--bg-alt, rgba(127, 127, 127, 0.1))); }
    .fnav-sub-toggle:focus-visible { outline: 2px solid var(--accent, #8429FF); outline-offset: -2px; }
    .fnav-item.closed .fnav-sub-toggle .fnav-chev { transform: rotate(-90deg); }
    .fnav-sub { display: grid; grid-template-rows: 1fr; transition: grid-template-rows 0.22s ease; }
    .fnav-item.closed .fnav-sub { grid-template-rows: 0fr; }
    .fnav-sub > div {
      display: flex; flex-direction: column; gap: 1px;
      min-height: 0; overflow: hidden;
      margin-left: 17px; padding: 2px 0 2px 9px;
      border-left: 1px solid var(--stroke, #e5e5e5);
    }
    .fnav-item.closed .fnav-sub > div { visibility: hidden; transition: visibility 0s 0.22s; }
    .fnav-links .fnav-sub a { height: 30px; padding: 0 10px; font-size: 13px; }
    .fnav-links .fnav-sub .fnav-ic { width: 14px; height: 14px; }
    .fnav-links a.parent-active { color: var(--text, #000); }
    .fnav-links a.parent-active .fnav-ic, .fnav-links a.parent-active .fnav-ic .a { color: var(--accent, #8429FF); }
    @media (prefers-reduced-motion: reduce) {
      .fnav-fold-body, .fnav-chev, .fnav-sheet, .fnav-sheet-scrim, .fnav-sub { transition: none !important; }
    }

    /* ---------- Phone and tablet ---------- */
    @media (max-width: 900px) {
      /* Room for the logo above the page, and for the tab bar (and a little
         air) below it. */
      body {
        padding-top: ${TOPBAR_H}px;
        padding-bottom: calc(${TABBAR_H + 16}px + ${INSET_B});
      }
      .fnav-sidebar { display: none; }
      /* The logo, at the top of the page: it scrolls away with it. */
      .fnav-topbar {
        position: absolute; top: 0; left: 0; right: 0; z-index: 99;
        height: ${TOPBAR_H}px;
        display: flex; align-items: center;
        padding: 0 calc(16px + ${INSET_R}) 0 calc(16px + ${INSET_L});
        box-sizing: border-box;
      }
      .fnav-topbar .fnav-brand { padding: 0; }
      .fnav-topbar .fnav-mark { width: 22px; height: 22px; }
      .fnav-topbar .fnav-word { font-size: 16.5px; }
      /* The page's name is the bar's, beside the mark (the mark goes home);
         at the right, how long ago the page's data was updated, a tap
         refreshing it (the page's own refresh where it has one). The pages
         are in the tab bar and its More sheet. */
      .fnav-topbar .fnav-word { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
      .fnav-topbar .fnav-brand { min-width: 0; }
      .fnav-upd {
        display: flex; align-items: center; gap: 5px; flex-shrink: 0;
        height: 32px; margin: 0 -6px 0 auto; padding: 0 6px;
        border: 0; border-radius: 8px; background: transparent;
        color: var(--text-3, #9A9AA6); font: 500 13px/1 var(--fnav-font); white-space: nowrap;
        cursor: pointer; -webkit-tap-highlight-color: transparent;
      }
      .fnav-upd[hidden] { display: none; }
      .fnav-upd svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
      .fnav-upd span { color: var(--text-2, #5E5E6B); font-variant-numeric: tabular-nums; }
      .fnav-upd:active { background: var(--bg-hover, rgba(0, 0, 0, 0.05)); }
      .fnav-upd:focus-visible { outline: 2px solid var(--accent, #8429FF); outline-offset: 1px; }
      .fnav-upd.spin svg { animation: fnav-spin 0.9s linear infinite; }
      @keyframes fnav-spin { to { transform: rotate(360deg); } }
      /* What the bar now says, the page's own line no longer repeats. */
      .fnav-moved { display: none !important; }
      .fnav-bare { min-height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; }
      /* The page's own heading says the same: it steps aside, kept for
         screen readers and search. */
      .fnav-titled {
        position: absolute !important; width: 1px !important; height: 1px !important;
        margin: -1px !important; padding: 0 !important; overflow: hidden !important;
        clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap !important; border: 0 !important;
      }

      /* The tab bar: the key pages, then More. */
      .fnav-tabbar {
        position: fixed; left: 0; right: 0; bottom: 0; z-index: 103;
        display: grid; grid-auto-flow: column; grid-auto-columns: 1fr;
        height: calc(${TABBAR_H}px + ${INSET_B});
        padding: 0 calc(8px + ${INSET_R}) ${INSET_B} calc(8px + ${INSET_L});
        box-sizing: border-box;
        background: var(--surface, #ffffff);
        border-top: 1px solid var(--stroke, #e5e5e5);
      }
      .fnav-tab {
        position: relative;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
        min-width: 0; padding: 0; margin: 0;
        border: 0; background: none;
        color: var(--text-secondary, #9BA3AF);
        font: 500 11px/1.1 var(--fnav-font);
        letter-spacing: 0.005em;
        text-decoration: none;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: color 0.15s;
      }
      /* The icon sits in a pill that fills in on the current page. */
      .fnav-pill {
        display: flex; align-items: center; justify-content: center;
        width: 52px; height: 28px;
        border-radius: 999px;
        transition: background 0.18s, transform 0.12s;
      }
      .fnav-tab .fnav-ic { width: 20px; height: 20px; color: inherit; }
      .fnav-tab.active, .fnav-tab[aria-expanded="true"] { color: var(--accent, #8429FF); font-weight: 600; }
      .fnav-tab.active .fnav-pill, .fnav-tab[aria-expanded="true"] .fnav-pill { background: var(--accent-bg, rgba(132, 41, 255, 0.10)); }
      /* With the sheet up, only More reads as chosen. */
      .fnav-tabbar.sheet-open .fnav-tab.active:not(.fnav-more) { color: var(--text-secondary, #9BA3AF); font-weight: 500; }
      .fnav-tabbar.sheet-open .fnav-tab.active:not(.fnav-more) .fnav-pill { background: transparent; }
      .fnav-tab:active .fnav-pill { transform: scale(0.94); }
      .fnav-tab:focus-visible { outline: none; }
      .fnav-tab:focus-visible .fnav-pill { box-shadow: 0 0 0 2px var(--accent, #8429FF); }

      /* More: a sheet that rises from behind the tab bar. */
      .fnav-sheet-scrim {
        position: fixed; inset: 0; z-index: 101;
        background: rgba(10, 10, 14, 0.36);
        opacity: 0; pointer-events: none;
        transition: opacity 0.24s ease;
      }
      .fnav-sheet-scrim.open { opacity: 1; pointer-events: auto; }
      .fnav-sheet {
        position: fixed; left: 0; right: 0; z-index: 102;
        bottom: calc(${TABBAR_H}px + ${INSET_B});
        max-height: calc(100dvh - ${TABBAR_H}px - ${INSET_B} - 40px);
        overflow-y: auto; overscroll-behavior: contain;
        padding: 0 calc(16px + ${INSET_R}) 16px calc(16px + ${INSET_L});
        box-sizing: border-box;
        background: var(--surface, #ffffff);
        border-radius: 20px 20px 0 0;
        box-shadow: 0 -18px 48px rgba(10, 10, 14, 0.16);
        transform: translateY(calc(100% + ${TABBAR_H + 24}px));
        visibility: hidden;
        transition: transform 0.32s cubic-bezier(0.32, 0.72, 0, 1), visibility 0s linear 0.32s;
      }
      .fnav-sheet.open {
        transform: translateY(0);
        visibility: visible;
        transition: transform 0.32s cubic-bezier(0.32, 0.72, 0, 1), visibility 0s;
      }
      .fnav-sheet.dragging { transition: none; }
      .fnav-sheet:focus { outline: none; }
      .fnav-grab {
        position: sticky; top: 0; z-index: 1;
        display: flex; justify-content: center;
        margin: 0 -16px; padding: 10px 0 14px;
        background: var(--surface, #ffffff);
        touch-action: none;
      }
      .fnav-grab::before {
        content: ''; width: 38px; height: 5px; border-radius: 999px;
        background: var(--stroke, #e5e5e5);
      }
      .fnav-sheet-group + .fnav-sheet-group { margin-top: 18px; }
      .fnav-sheet-label {
        padding: 0 4px 8px;
        font: 500 12px/1.2 var(--fnav-font);
        letter-spacing: 0.01em;
        color: var(--text-secondary, #9BA3AF);
      }
      .fnav-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .fnav-tile {
        display: flex; align-items: center; gap: 11px;
        min-width: 0; height: 50px; padding: 0 14px;
        border: 1px solid var(--stroke, #e5e5e5);
        border-radius: 14px;
        background: var(--surface, #ffffff);
        color: var(--text, #000);
        font: 500 14px/1.1 var(--fnav-font);
        letter-spacing: -0.01em;
        text-decoration: none;
        -webkit-tap-highlight-color: transparent;
        transition: background 0.12s, border-color 0.12s, transform 0.12s;
      }
      .fnav-tile .fnav-ic { width: 18px; height: 18px; }
      .fnav-tile .fl-n { display: none; }
      /* Small phones: a little less air in a tile, so its name keeps its line;
         the narrowest take a page's short name. */
      @media (max-width: 380px) { .fnav-tile { gap: 9px; padding: 0 12px; } }
      @media (max-width: 352px) { .fnav-tile .fl-w { display: none; } .fnav-tile .fl-n { display: inline; } }
      @media (max-width: 370px) { .fnav-tile .fl-long .fl-w { display: none; } .fnav-tile .fl-long .fl-n { display: inline; } }
      .fnav-tile:active { transform: scale(0.98); background: var(--bg-hover, var(--bg-alt, rgba(127, 127, 127, 0.08))); }
      .fnav-tile:focus-visible { outline: 2px solid var(--accent, #8429FF); outline-offset: 1px; }
      .fnav-tile.active { border-color: transparent; background: var(--accent-bg, rgba(132, 41, 255, 0.08)); color: var(--accent, #8429FF); font-weight: 600; }
      .fnav-tile.active .fnav-ic, .fnav-tile.active .fnav-ic .a { color: var(--accent, #8429FF); }
      .fnav-sheet .fnav-foot { margin: 20px 0 0; padding: 0; }
      .fnav-sheet .fnav-theme button { height: 40px; font-size: 14px; }
    }
  `;

  const CHEVRON = '<svg class="fnav-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>';
  // A page with pages under it is the current one only on itself; on one of
  // its own it reads as their parent.
  const exact = (href) => path === href;
  const current = (p) => (p.sub ? exact(p.href) : isActive(p.href));
  const here = (p) => (current(p) ? ' aria-current="page"' : '');
  const KEY = GROUPS.filter(g => !g.label).flatMap(g => g.pages);
  const MORE = GROUPS.filter(g => g.label);
  const HERE = GROUPS.flatMap(g => g.pages.flatMap(p => [p].concat(p.sub || []))).find(current) || null;

  // Sidebar links (desktop).
  const link = (p) => {
    const badge = p.badge ? `<span class="fnav-badge">${p.badge}</span>` : '';
    const inSub = p.sub && p.sub.some(s => isActive(s.href));
    const cls = [current(p) ? 'active' : '', inSub ? 'parent-active' : '', KEY.includes(p) ? 'fnav-key' : ''].filter(Boolean).join(' ');
    const a = `<a href="${p.href}"${cls ? ` class="${cls}"` : ''}${here(p)}>${icon(p.icon)}<span class="fnav-label">${p.label}</span>${badge}</a>`;
    if (!p.sub) return a;
    // Closed whenever the site is entered; open on its own pages, and as left
    // while browsing (this visit's choice, not a remembered one).
    let open = inSub;
    if (!open) { try { open = sessionStorage.getItem(subKey(p)) === 'open'; } catch {} }
    const id = 'fnav-sub-' + p.label.toLowerCase().replace(/\W+/g, '-');
    return `<div class="fnav-item${open ? '' : ' closed'}" data-key="${subKey(p)}">${a}`
      + `<button type="button" class="fnav-sub-toggle" aria-expanded="${open}" aria-controls="${id}" aria-label="${p.label} pages">${CHEVRON}</button>`
      + `<div class="fnav-sub" id="${id}"><div>${p.sub.map(s => `<a href="${s.href}"${isActive(s.href) ? ' class="active"' : ''}${isActive(s.href) ? ' aria-current="page"' : ''}>`
        + `${s.icon ? icon(s.icon) : ''}<span class="fnav-label">${s.label}</span></a>`).join('')}</div></div></div>`;
  };
  const subKey = (p) => 'fusionstats_nav_sub_' + p.label.toLowerCase();
  const foldKey = (g) => 'fusionstats_nav_' + g.label.toLowerCase();
  const startsOpen = (g) => {
    if (g.pages.some(p => isActive(p.href))) return true;
    try { return sessionStorage.getItem(foldKey(g)) === 'open'; } catch { return false; }
  };
  const links = GROUPS.map((g, i) => {
    const items = g.pages.map(link).join('');
    if (!g.label) return `<div class="fnav-group">${items}</div>`;
    if (!g.folds) {
      return `<div class="fnav-group${g.end ? ' fnav-end' : ''}" role="group" aria-labelledby="fnav-g${i}">`
        + `<div class="fnav-group-label" id="fnav-g${i}">${g.label}</div>${items}</div>`;
    }
    const open = startsOpen(g);
    return `<div class="fnav-group fnav-fold${open ? '' : ' collapsed'}" data-key="${foldKey(g)}">`
      + `<button type="button" class="fnav-group-label fnav-fold-toggle" id="fnav-g${i}" aria-expanded="${open}" aria-controls="fnav-g${i}-list">${g.label}${CHEVRON}</button>`
      + `<div class="fnav-fold-body" id="fnav-g${i}-list" role="group" aria-labelledby="fnav-g${i}"><div>${items}</div></div></div>`;
  }).join('');

  // Tab bar and More sheet (phone and tablet).
  const pill = (name) => `<span class="fnav-pill">${icon(name)}</span>`;
  const inMore = MORE.some(g => g.pages.some(p => isActive(p.href)));
  // The tab bar puts Explorer before Stocks (the side menu keeps Stocks first).
  const TAB_ORDER = ['/', '/explorer', '/stocks'];
  const keyTabs = KEY.slice().sort((a, b) => TAB_ORDER.indexOf(a.href) - TAB_ORDER.indexOf(b.href));
  const tabs = keyTabs.map(p => `<a class="fnav-tab fnav-key${isActive(p.href) ? ' active' : ''}" href="${p.href}"${here(p)}>`
      + `${pill(p.icon)}<span>${p.label}</span></a>`).join('')
    + `<button type="button" class="fnav-tab fnav-more${inMore ? ' active' : ''}" id="fnav-more" aria-expanded="false"`
    + ` aria-controls="fnav-sheet" aria-haspopup="dialog">${pill('more')}<span>More</span></button>`;
  const SUBS = KEY.filter(p => p.sub).map(p => ({ label: p.label, pages: p.sub }));
  const tiles = SUBS.concat(MORE).map(g => `<div class="fnav-sheet-group" role="group" aria-label="${g.label}">`
      + `<div class="fnav-sheet-label">${g.label}</div><div class="fnav-tiles">`
      + g.pages.map(p => `<a class="fnav-tile${isActive(p.href) ? ' active' : ''}" href="${p.href}"${here(p)}>`
          + `${icon(p.icon)}<span class="fnav-label${p.long ? ' fl-long' : ''}">${p.short ? `<span class="fl-w">${p.label}</span><span class="fl-n">${p.short}</span>` : p.label}</span></a>`).join('')
      + `</div></div>`).join('');

  const THEME_SWITCH = `<div class="fnav-foot">
      <div class="fnav-theme" role="group" aria-label="Theme">
        <button type="button" data-theme-pick="light" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9"/></svg>Light</button>
        <button type="button" data-theme-pick="dark" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 9.6A5.8 5.8 0 0 1 6.4 2.5a5.8 5.8 0 1 0 7.1 7.1z"/></svg>Dark</button>
        <button type="button" data-theme-pick="purple" aria-pressed="false"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8l1.8 4.4 4.4 1.8-4.4 1.8L8 14.2l-1.8-4.4L1.8 8l4.4-1.8z"/></svg>Purple</button>
      </div>
    </div>`;

  // Room for the bars on a notched phone; zero insets everywhere else.
  function coverViewport() {
    const vp = document.querySelector('meta[name="viewport"]');
    if (vp && !/viewport-fit/.test(vp.content)) vp.content += ', viewport-fit=cover';
  }
  coverViewport();

  // The next page, ready before the tap lands (Chrome; others ignore this).
  // The key pages are prerendered when a link is pressed — or hovered, on a
  // desktop — and the rest have their HTML fetched. A prerendered page holds
  // anything with an effect (analytics, starting a refresh) until it is shown.
  function speculate() {
    if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'))) return;
    const not = { not: { href_matches: location.pathname } };
    const rules = {
      prerender: [{ where: { and: [{ selector_matches: '#fnav-root a.fnav-key' }, not] }, eagerness: 'moderate' }],
      prefetch: [{ where: { and: [{ selector_matches: '#fnav-root a[href^="/"]' }, not] }, eagerness: 'moderate' }],
    };
    const s = document.createElement('script');
    s.type = 'speculationrules';
    s.textContent = JSON.stringify(rules);
    document.head.appendChild(s);
  }

  const inject = () => {
    coverViewport();
    // The nav is set in Geist, like the redesigned pages; load it where a page doesn't.
    if (!document.querySelector('link[href*="family=Geist:"]')) {
      const font = document.createElement('link');
      font.rel = 'stylesheet';
      font.href = 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap';
      document.head.appendChild(font);
    }
    // Style first so legacy nav is hidden immediately.
    const style = document.createElement('style');
    style.id = 'fnav-style';
    style.textContent = css;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.id = 'fnav-root';
    wrap.innerHTML = `
      <header class="fnav-topbar">
        <a class="fnav-brand" href="/" aria-label="Fusion Ecosystem home">${MARK}<span class="fnav-word">${HERE ? HERE.label : 'Ecosystem'}</span></a>
        <button type="button" class="fnav-upd" id="fnav-upd" hidden><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.25 8a5.25 5.25 0 1 1-1.54-3.71"/><path d="M13.4 2.4v2.9h-2.9"/></svg><span></span></button>
      </header>
      <aside class="fnav-sidebar" id="fnav-aside">
        <a class="fnav-brand" href="/" aria-label="Fusion Ecosystem home">${LOGO}</a>
        <nav class="fnav-links" aria-label="Pages">${links}</nav>
        ${lightOnly ? '' : THEME_SWITCH}
      </aside>
      <nav class="fnav-tabbar" aria-label="Pages">${tabs}</nav>
      <div class="fnav-sheet-scrim" id="fnav-sheet-scrim"></div>
      <div class="fnav-sheet" id="fnav-sheet" role="dialog" aria-modal="true" aria-label="More pages" tabindex="-1">
        <div class="fnav-grab" aria-hidden="true"></div>
        ${tiles}
        ${lightOnly ? '' : THEME_SWITCH}
      </div>
    `;
    document.body.insertBefore(wrap, document.body.firstChild);
    // Remove the page's own old top nav if present.
    document.querySelectorAll('nav.top-nav').forEach(n => n.remove());

    // The theme switches (sidebar and sheet): remembered for every page, and
    // followed by other open tabs of the site.
    const picks = wrap.querySelectorAll('button[data-theme-pick]');
    const showPick = () => picks.forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.themePick === window.FusionTheme.choice())));
    picks.forEach(b => b.addEventListener('click', () => {
      try { localStorage.setItem(THEME_KEY, b.dataset.themePick); } catch (e) {}
      applyTheme(b.dataset.themePick);
      showPick();
    }));
    window.addEventListener('storage', (e) => {
      if (e.key === THEME_KEY) { applyTheme(storedTheme()); showPick(); }
    });
    showPick();

    // Folding groups: open or close, remember it, and bring an opened group into view.
    wrap.querySelectorAll('.fnav-fold-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fold = btn.closest('.fnav-fold');
        const isOpen = !fold.classList.toggle('collapsed');
        btn.setAttribute('aria-expanded', String(isOpen));
        try { sessionStorage.setItem(fold.dataset.key, isOpen ? 'open' : 'closed'); } catch {}
        if (isOpen) setTimeout(() => fold.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 240);
      });
    });

    // A page's own pages: open or close them, and remember it.
    wrap.querySelectorAll('.fnav-sub-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.fnav-item');
        const isOpen = !item.classList.toggle('closed');
        btn.setAttribute('aria-expanded', String(isOpen));
        try { sessionStorage.setItem(item.dataset.key, isOpen ? 'open' : 'closed'); } catch {}
      });
    });

    // More: open and close the sheet. It closes on More again, the scrim,
    // Escape, a link, or a swipe down.
    const sheet = document.getElementById('fnav-sheet');
    const scrim = document.getElementById('fnav-sheet-scrim');
    const more = document.getElementById('fnav-more');
    const hereBtn = document.getElementById('fnav-here');
    let lastFocus = null, opener = more;
    const setOpen = (v) => {
      if (v === sheet.classList.contains('open')) return;
      sheet.classList.toggle('open', v);
      scrim.classList.toggle('open', v);
      more.parentNode.classList.toggle('sheet-open', v);
      more.setAttribute('aria-expanded', String(v));
      if (hereBtn) hereBtn.setAttribute('aria-expanded', String(v));
      document.documentElement.style.overflow = v ? 'hidden' : '';   // the page stays put behind it
      sheet.style.transform = '';
      if (v) { lastFocus = document.activeElement; sheet.scrollTop = 0; sheet.focus({ preventScroll: true }); }
      else if (lastFocus && sheet.contains(document.activeElement)) opener.focus({ preventScroll: true });
    };
    more.addEventListener('click', () => { opener = more; setOpen(!sheet.classList.contains('open')); });
    if (hereBtn) hereBtn.addEventListener('click', () => { opener = hereBtn; setOpen(!sheet.classList.contains('open')); });
    scrim.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sheet.classList.contains('open')) setOpen(false);
      // Keep Tab inside the open sheet.
      if (e.key === 'Tab' && sheet.classList.contains('open')) {
        const f = [...sheet.querySelectorAll('a, button')];
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    // Back from a page opened from the sheet: closed, not as it was left.
    window.addEventListener('pageshow', () => setOpen(false));
    // A swipe down closes it: from the grabber, or from anywhere once the
    // sheet is scrolled to its top.
    let y0 = null, dy = 0, t0 = 0;
    sheet.addEventListener('touchstart', (e) => {
      if (!sheet.classList.contains('open') || e.touches.length !== 1) return;
      if (sheet.scrollTop > 0 && !e.target.closest('.fnav-grab')) return;
      y0 = e.touches[0].clientY; dy = 0; t0 = Date.now();
    }, { passive: true });
    sheet.addEventListener('touchmove', (e) => {
      if (y0 == null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      if (dy > 4) { sheet.classList.add('dragging'); sheet.style.transform = `translateY(${dy}px)`; }
      if (dy > 4 && e.cancelable) e.preventDefault();
    }, { passive: false });
    const endDrag = () => {
      if (y0 == null) return;
      const fast = dy > 30 && dy / Math.max(1, Date.now() - t0) > 0.5;
      sheet.classList.remove('dragging');
      y0 = null;
      if (dy > 80 || fast) setOpen(false); else sheet.style.transform = '';
    };
    sheet.addEventListener('touchend', endDrag);
    sheet.addEventListener('touchcancel', endDrag);

    // The bar's "updated" at the right: the page's own "Updated … ago" (Key
    // Metrics' #lastUpdated, Stocks' #updated, the others' #status), kept
    // current and said short (39m, 2h, 3d); on a phone the page's line hides.
    (function updated() {
      const btn = document.getElementById('fnav-upd'), out = btn.querySelector('span');
      const UNIT = { s: 's', sec: 's', m: 'm', min: 'm', mins: 'm', minute: 'm', minutes: 'm', h: 'h', hr: 'h', hrs: 'h', hour: 'h', hours: 'h', d: 'd', day: 'd', days: 'd' };
      const short = (t) => {
        if (/just now/i.test(t)) return 'now';
        const m = /(\d+)\s*(s|sec|mins?|minutes?|m|hrs?|hours?|h|days?|d)\b/i.exec(t);
        return m ? m[1] + UNIT[m[2].toLowerCase()] + ' ago' : '';
      };
      let src = null, line = null;
      const read = () => {
        src = document.getElementById('lastUpdated') || document.getElementById('updated') || document.getElementById('status');
        const text = src ? src.textContent.replace(/\s+/g, ' ').trim() : '';
        const s = /^updated\b|ago$/i.test(text) ? short(text) : '';
        // The line to hide: Key Metrics' whole meta row (its vault count goes
        // with it), else the element itself.
        const was = line;
        line = s && src ? (src.closest('.mast-meta') || src) : null;
        if (was && was !== line) was.classList.remove('fnav-moved');
        if (line) line.classList.add('fnav-moved');
        if (out.textContent !== s) out.textContent = s;   // only on a change: the watcher sees its own writes
        // A page header with nothing left to show on a phone (its title in
        // the bar, its "updated" too) gives up its room and its line, so the
        // page starts right under the bar.
        const head = document.querySelector('.ui-masthead, header.masthead');
        if (head) {
          const shown = [...head.querySelectorAll('*')].some(e => !e.children.length && e.getClientRects().length
            && !e.closest('.fnav-titled, .fnav-moved') && (e.textContent.trim() || /^(IMG|SVG|INPUT|BUTTON)$/i.test(e.tagName)));
          head.classList.toggle('fnav-bare', !shown);
        }
        btn.hidden = !s;
        btn.setAttribute('aria-label', s ? 'Updated ' + s + ': refresh' : 'Refresh');
      };
      read();
      // Again once the bar has taken the page's title (below, at load).
      setTimeout(read, 0);
      new MutationObserver(read).observe(document.body, { childList: true, subtree: true, characterData: true });
      btn.addEventListener('click', () => {
        const own = document.getElementById('refreshBtn');
        if (own && !own.hidden && !own.disabled) {
          btn.classList.add('spin');
          own.click();
          setTimeout(() => btn.classList.remove('spin'), 1500);
        } else location.reload();
      });
    })();

    if (HERE) {
      // The page's heading, when it names the page: on a phone the bar says it.
      // Watched, as a page may change it (a vault's name on the Explorer).
      const same = (t) => t.replace(/\s+/g, ' ').trim().toLowerCase() === HERE.label.toLowerCase();
      let watched = null;
      const mark = () => {
        const h1 = document.querySelector('h1');
        if (!h1) return;
        h1.classList.toggle('fnav-titled', same(h1.textContent));
        if (watched !== h1 && window.MutationObserver) {
          watched = h1;
          new MutationObserver(() => h1.classList.toggle('fnav-titled', same(h1.textContent))).observe(h1, { childList: true, characterData: true, subtree: true });
        }
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark); else mark();
    }

    speculate();
  };

  if (document.body) inject();
  else document.addEventListener('DOMContentLoaded', inject);

  // "Copy as .md" at the top right of the page (copy-md.js): a desktop's,
  // loaded once the window is wide enough to show it.
  const wide = window.matchMedia ? window.matchMedia('(min-width: 901px)') : null;
  const copyMd = () => {
    if (!wide || !wide.matches || document.getElementById('md-copy-js')) return;
    const js = document.createElement('script');
    js.id = 'md-copy-js'; js.src = '/copy-md.js'; js.async = true;
    document.head.appendChild(js);
  };
  copyMd();
  if (wide) { if (wide.addEventListener) wide.addEventListener('change', copyMd); else if (wide.addListener) wide.addListener(copyMd); }
})();
