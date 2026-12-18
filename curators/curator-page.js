// curators/curator-page.js — a curator's page in the Curator Area: every
// Fusion vault one operator runs (explorer/vaults/index.json's op), together.
// The page names its operator on <body>: data-op (operators.js's id),
// data-op-name, data-op-file (the start of a download's name).
//
// Read in the browser from the Explorer's files, a file a vault:
//   explorer/vaults/<chain>-<addr>.json    its TVL a day, holders, allocation
//   explorer/activity/<chain>-<addr>.json  its deposits and withdrawals
// and ipor-vaults.json for the names and today's TVL.
//
// Each dollar is counted once. The operator's vaults hold each other (a stock
// carry trade parks its borrowed USDC in the operator's own lending vault), so
// a vault's stake in another of the same operator's vaults on its network is
// taken off the total. Deposits and withdrawals by any Fusion vault are left
// out of the flows and the wallets.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const DAY = 864e5;
  const OP = document.body.dataset.op;
  const NAME = document.body.dataset.opName || OP;
  const FILE = document.body.dataset.opFile || OP;
  const cssVar = (n, f) => (getComputedStyle(document.documentElement).getPropertyValue(n) || '').trim() || f;
  const usd = (v) => UI.usd(v);
  const whole = (v) => '$' + Math.round(v).toLocaleString('en-US');
  const num = (v) => Math.round(v).toLocaleString('en-US');
  const iso = (day) => new Date(day * DAY).toISOString().slice(0, 10);
  const date = (day, o) => new Date(day * DAY).toLocaleDateString('en-US', Object.assign({ month: 'short', day: 'numeric', timeZone: 'UTC' }, o));
  const stamp = () => new Date().toISOString().slice(0, 10);
  const RANGES = { 30: 30, 90: 90, 365: 365, all: Infinity };
  const SPANS = { 30: 'Last 30 days', 90: 'Last 90 days', 365: 'Last 12 months' };
  // A week starts on Monday (day 0, 1 Jan 1970, was a Thursday).
  const weekOf = (d) => d - ((d + 3) % 7);

  let D = null;

  // ---- Data ----------------------------------------------------------------
  const get = (f) => fetch('/' + f).then(r => (r.ok ? r.json() : null)).catch(() => null);

  async function load() {
    const [idx, ipor] = await Promise.all([get('explorer/vaults/index.json'), get('ipor-vaults.json')]);
    if (!idx || !idx.op) return null;
    const keys = Object.keys(idx.op).filter(k => idx.op[k] === OP);
    if (!keys.length) return null;
    const keyOf = (v) => String(v.chain || 'ethereum').toLowerCase() + '-' + String(v.address).toLowerCase();
    const live = {};
    for (const v of (ipor && ipor.vaults) || []) live[keyOf(v)] = v;
    // Every Fusion vault: a deposit from one is a vault's, not a person's.
    const fusion = new Set(Object.keys(live).concat(Object.keys(idx.op), Object.keys(idx.tvm || {})).map(k => k.split('-').pop()));
    // The operator's own vaults, by network and name, as another vault's
    // allocation names them.
    const own = new Set(keys.filter(k => live[k]).map(k => k.split('-')[0] + '|' + live[k].name));

    const files = await Promise.all(keys.map(k => Promise.all([get('explorer/vaults/' + k + '.json'), get('explorer/activity/' + k + '.json')])));
    const vaults = keys.map((k, i) => ({ key: k, chain: k.split('-')[0], address: k.split('-').pop(), ipor: live[k] || null,
      file: files[i][0], activity: files[i][1] }));

    // The days: from the first reading to today.
    const withDays = vaults.filter(v => v.file && v.file.days && v.file.days.tvl && v.file.days.tvl.v.length);
    if (!withDays.length) return null;
    const liveDay = ipor && ipor.updatedAt ? Math.floor(Date.parse(ipor.updatedAt) / DAY) : 0;
    let lo = Infinity, hi = 0;
    for (const v of withDays) { const t = v.file.days.tvl; lo = Math.min(lo, t.from); hi = Math.max(hi, t.from + t.v.length - 1); }
    const last = Math.max(hi, liveDay);
    const n = last - lo + 1;
    const total = new Array(n).fill(0), inner = new Array(n).fill(0);
    for (const v of withDays) {
      const t = v.file.days.tvl;
      let cur = 0;
      for (let d = t.from; d <= last; d++) {
        const i = d - t.from;
        if (i < t.v.length && t.v[i] != null) cur = t.v[i];
        total[d - lo] += cur;
      }
      // Today: what IPOR's API reads now, as on every other page.
      if (liveDay === last && v.ipor && v.ipor.tvl >= 0) total[last - lo] += v.ipor.tvl - cur;
      v.now = liveDay === last && v.ipor ? v.ipor.tvl : cur;
      // Its stake in the operator's other vaults, a day.
      const al = v.file.allocation;
      if (!al || !al.days || !al.days.length) continue;
      const ids = Object.keys(al.names || {}).filter(id => Number(id) >= 100001 && own.has(v.chain + '|' + al.names[id]));
      if (!ids.length) continue;
      let at = 0, val = 0;
      for (let d = al.days[0][0]; d <= last; d++) {
        while (at < al.days.length && al.days[at][0] <= d) { const m = al.days[at][1] || {}; val = ids.reduce((s, id) => s + (Number(m[id]) || 0), 0); at++; }
        if (d >= lo) inner[d - lo] += val;
      }
    }
    const tvl = total.map((t, i) => Math.max(0, t - inner[i]));
    let first = lo + Math.max(0, tvl.findIndex(x => x >= 1000));

    // Deposits and withdrawals by people (not vaults), a day.
    const byDay = new Map(), firstDep = new Map();
    let actFirst = Infinity;
    const rows = [];
    for (const v of vaults) for (const r of (v.activity && v.activity.rows) || []) if (r[0]) rows.push(r);
    rows.sort((a, b) => a[0] - b[0]);
    for (const [ts, kind, , value, owner] of rows) {
      const who = String(owner || '').toLowerCase();
      if (!who || fusion.has(who)) continue;
      const d = Math.floor(ts / 86400);
      actFirst = Math.min(actFirst, d);
      let e = byDay.get(d);
      if (!e) byDay.set(d, e = { dep: 0, wd: 0, nDep: 0, nWd: 0, who: new Set(), fresh: 0 });
      if (kind === 1) {
        e.dep += value || 0; e.nDep++;
        if (!firstDep.has(who)) { firstDep.set(who, d); e.fresh++; }
      } else { e.wd += value || 0; e.nWd++; }
      e.who.add(who);
    }
    const actLast = Math.max(last, ...byDay.keys());
    const cum = [];
    for (let d = actFirst, c = 0; d <= actLast; d++) { c += (byDay.get(d) || {}).fresh || 0; cum.push(c); }

    // Holders today: each wallet once, however many of the vaults it holds.
    const holders = new Set();
    for (const v of vaults) for (const [a, b] of (v.file && v.file.holders && v.file.holders.all) || []) if (b > 0 && !fusion.has(a)) holders.add(a);
    const tvm = keys.reduce((s, k) => s + ((idx.tvm || {})[k] || 0), 0) - inner[n - 1];

    return { lo, last, first, tvl, total, inner, vaults, withDays, byDay, firstDep, actFirst, actLast, cum, holders, tvm,
      updatedAt: ipor && ipor.updatedAt, missing: vaults.filter(v => !v.file || !v.file.days) };
  }

  // ---- Figures ---------------------------------------------------------------
  function figures() {
    const figs = document.querySelectorAll('#figures .ui-figure');
    const set = (i, v, s) => { figs[i].querySelector('.v').textContent = v; figs[i].querySelector('.s').textContent = s; };
    const now = D.tvl[D.tvl.length - 1];
    const counted = D.withDays.filter(v => v.now >= 1000).length;
    set(0, usd(now), 'across ' + counted + ' vaults');
    set(1, usd(D.tvm), 'borrowing included');
    const month = [...D.firstDep.values()].filter(d => d > D.actLast - 30).length;
    set(2, num(D.firstDep.size), '+' + num(month) + ' in 30 days');
    set(3, num(D.holders.size), 'wallets holding now');
  }

  // ---- Charts ----------------------------------------------------------------
  const CONFIG = { displayModeBar: false, responsive: true, doubleClick: false, scrollZoom: false, showTips: false };
  const span = (range, first, last) => [Math.max(first, last - RANGES[range] + 1), last];
  const weekly = (range) => range === '365' || range === 'all';
  function layout(range, from, to, y) {
    return {
      autosize: true,
      margin: { l: 70, r: 20, t: 20, b: 50 },
      plot_bgcolor: 'rgba(0,0,0,0)', paper_bgcolor: 'rgba(0,0,0,0)',
      font: { family: 'Geist, -apple-system, sans-serif', color: cssVar('--text-2', '#5E5E6B'), size: 12 },
      xaxis: { type: 'date', tickformat: to - from <= 200 ? '%b %-d' : "%b '%y", nticks: 6, showgrid: false, ticks: 'outside', ticklen: 6, tickcolor: 'rgba(0,0,0,0)', showline: false },
      yaxis: Object.assign({ rangemode: 'tozero', showgrid: true, gridcolor: cssVar('--line', '#EEE'), griddash: '4px,8px', zeroline: false }, y),
      showlegend: false, hovermode: 'x unified', hoverdistance: -1, spikedistance: -1, dragmode: false, bargap: 0.25,
    };
  }
  // Days (or weeks, for a year and more) from..to, each with fn's sum.
  function buckets(range, from, to) {
    const out = [];
    if (!weekly(range)) { for (let d = from; d <= to; d++) out.push({ d, days: [d] }); return out; }
    for (let w = weekOf(from); w <= to; w += 7) {
      const days = [];
      for (let d = Math.max(w, from); d <= Math.min(w + 6, to); d++) days.push(d);
      out.push({ d: w, days });
    }
    return out;
  }
  const head = (x, range) => (weekly(range) ? FusionChart.when(x).replace('">', '">Week of ') : FusionChart.when(x));
  const POS = () => cssVar('--pos', '#16A34A'), NEG = () => cssVar('--neg', '#DC2626');

  // Each chart has two views: per period (a bar a day, or a week from a year
  // up) and cumulative (a running total, a point a day). TVL is a running
  // total already; its per-period view is the change.
  const cad = (range) => (weekly(range) ? ' A bar a week.' : ' A bar a day.');
  const sign = (v) => (v < 0 ? '−' : '+') + usd(Math.abs(v));
  const daysOf = (from, to) => { const out = []; for (let d = from; d <= to; d++) out.push(d); return out; };
  const CHARTS = {
    tvl: {
      first: () => D.first,
      what: (m) => (m === 'cum' ? 'the line is every vault\'s TVL together, each dollar counted once, a reading a day'
        : 'each bar is how much the TVL of every vault together rose or fell, each dollar counted once'),
      figure(range, m) {
        const [from, to] = span(range, D.first, D.last);
        const at = (d) => D.tvl[Math.max(D.first, Math.min(d, D.last)) - D.lo];
        if (m === 'cum') {
          const days = daysOf(from, to);
          return { traces: [FusionChart.growth({ type: 'scatter', name: 'TVL', x: days.map(iso), y: days.map(at) })],
            layout: layout(range, from, to, { tickformat: '$,.2~s' }) };
        }
        const bs = buckets(range, from, to);
        const y = bs.map(b => at(b.days[b.days.length - 1]) - (b.days[0] > D.first ? at(b.days[0] - 1) : 0));
        return { traces: [{ type: 'bar', name: 'Change', x: bs.map(b => iso(b.d)), y, marker: { color: y.map(v => (v < 0 ? NEG() : POS())) } }],
          layout: layout(range, from, to, { tickformat: '$,.2~s', rangemode: 'normal', zeroline: true, zerolinecolor: cssVar('--line-strong', '#DDD') }) };
      },
      describe: (pts, range, m) => (m === 'cum' ? FusionChart.when(pts[0].x) + '<div class="hv-big">' + whole(pts[0].y) + '</div>'
        : head(pts[0].x, range) + '<div class="hv-big">' + sign(pts[0].y) + '</div>'),
      note(range, m) {
        const [from, to] = span(range, D.first, D.last);
        const a = D.tvl[from - D.lo], b = D.tvl[to - D.lo], d = b - a;
        if (range === 'all') return 'Since ' + date(from, { year: 'numeric' }) + '. <b>' + usd(b) + '</b> today, each dollar counted once: '
          + usd(D.inner[D.inner.length - 1]) + ' the vaults hold in each other is left out.' + (m === 'cum' ? '' : cad(range));
        return sign(d) + (a > 0 ? ' (' + (d < 0 ? '−' : '+') + Math.abs(d / a * 100).toFixed(1) + '%)' : '')
          + ' over the ' + SPANS[range].toLowerCase() + ', from ' + usd(a) + ' to <b>' + usd(b) + '</b>.' + (m === 'cum' ? '' : cad(range));
      },
      csv() {
        const vs = D.withDays;
        const rows = [['date'].concat(vs.map(v => 'tvl_' + v.chain + '_' + v.address + '_usd'), ['held_by_own_vaults_usd', 'tvl_usd', 'change_usd'])];
        for (let d = D.first; d <= D.last; d++) {
          rows.push([iso(d)].concat(vs.map(v => { const t = v.file.days.tvl, i = Math.min(d - t.from, t.v.length - 1); return i < 0 ? 0 : (d === D.last ? v.now : t.v[i] || 0).toFixed(0); }),
            [D.inner[d - D.lo].toFixed(0), D.tvl[d - D.lo].toFixed(0), (D.tvl[d - D.lo] - (d > D.first ? D.tvl[d - 1 - D.lo] : 0)).toFixed(0)]));
        }
        return rows;
      },
    },
    flows: {
      first: () => D.actFirst,
      legend: () => [[POS(), 'Deposits'], [NEG(), 'Withdrawals'], [cssVar('--text', '#111'), 'Net']],
      what: (m) => (m === 'cum' ? 'deposits (up) and withdrawals (down) by wallets added up from the start of the span, and the net of the two'
        : 'bars are deposits (up) and withdrawals (down) by wallets, the line what stayed') + '; deposits by other vaults are left out',
      figure(range, m) {
        const [from, to] = span(range, D.actFirst, D.actLast);
        const bs = m === 'cum' ? daysOf(from, to).map(d => ({ d, days: [d] })) : buckets(range, from, to);
        const sum = (b, k) => b.days.reduce((s, d) => s + ((D.byDay.get(d) || {})[k] || 0), 0);
        const x = bs.map(b => iso(b.d));
        let dep = bs.map(b => sum(b, 'dep')), wd = bs.map(b => -sum(b, 'wd'));
        const run = (a) => { let c = 0; return a.map(v => (c += v)); };
        if (m === 'cum') { dep = run(dep); wd = run(wd); }
        const net = dep.map((v, i) => v + wd[i]);
        const y = { tickformat: '$,.2~s', rangemode: 'normal', zeroline: true, zerolinecolor: cssVar('--line-strong', '#DDD') };
        if (m === 'cum') {
          return { traces: [
            { type: 'scatter', mode: 'lines', name: 'Deposits', x, y: dep, line: { color: POS(), width: 2 } },
            { type: 'scatter', mode: 'lines', name: 'Withdrawals', x, y: wd, line: { color: NEG(), width: 2 } },
            { type: 'scatter', mode: 'lines', name: 'Net', x, y: net, line: { color: cssVar('--text', '#111'), width: 2 } },
          ], layout: layout(range, from, to, y) };
        }
        return { traces: [
          { type: 'bar', name: 'Deposits', x, y: dep, marker: { color: POS() } },
          { type: 'bar', name: 'Withdrawals', x, y: wd, marker: { color: NEG() } },
          { type: 'scatter', mode: 'lines', name: 'Net', x, y: net, line: { color: cssVar('--text', '#111'), width: 1.5, shape: 'hvh' } },
        ], layout: Object.assign(layout(range, from, to, y), { barmode: 'relative' }) };
      },
      describe(pts, range, m) {
        const by = {}; pts.forEach(p => { by[p.data.name] = p.y; });
        return (m === 'cum' ? FusionChart.when(pts[0].x) : head(pts[0].x, range)) + FusionChart.row(POS(), 'Deposits', usd(by.Deposits || 0))
          + FusionChart.row(NEG(), 'Withdrawals', usd(Math.abs(by.Withdrawals || 0)))
          + FusionChart.row(null, 'Net', sign(by.Net || 0));
      },
      note(range, m) {
        const [from, to] = span(range, D.actFirst, D.actLast);
        let dep = 0, wd = 0, nd = 0;
        for (let d = from; d <= to; d++) { const e = D.byDay.get(d); if (e) { dep += e.dep; wd += e.wd; nd += e.nDep; } }
        return (range === 'all' ? 'Since ' + date(from, { year: 'numeric' }) : SPANS[range]) + ': <b>' + usd(dep) + '</b> deposited in '
          + num(nd) + ' deposits, ' + usd(wd) + ' withdrawn, net ' + sign(dep - wd) + '.' + (m === 'cum' ? '' : cad(range));
      },
      csv() {
        const rows = [['date', 'deposits_usd', 'withdrawals_usd', 'net_usd', 'deposits', 'withdrawals', 'deposits_to_date_usd', 'withdrawals_to_date_usd', 'net_to_date_usd']];
        let a = 0, b = 0;
        for (let d = D.actFirst; d <= D.actLast; d++) {
          const e = D.byDay.get(d) || { dep: 0, wd: 0, nDep: 0, nWd: 0 }; a += e.dep; b += e.wd;
          rows.push([iso(d), e.dep.toFixed(0), e.wd.toFixed(0), (e.dep - e.wd).toFixed(0), e.nDep, e.nWd, a.toFixed(0), b.toFixed(0), (a - b).toFixed(0)]);
        }
        return rows;
      },
    },
    depositors: {
      first: () => D.actFirst,
      what: (m) => (m === 'cum' ? 'the line is how many wallets have deposited so far, each counted once, at its first deposit'
        : 'each bar is the wallets that made their first deposit'),
      figure(range, m) {
        const [from, to] = span(range, D.actFirst, D.actLast);
        if (m === 'cum') {
          const days = daysOf(from, to);
          return { traces: [FusionChart.growth({ type: 'scatter', name: 'Depositors', x: days.map(iso), y: days.map(d => D.cum[d - D.actFirst]),
            customdata: days.map(d => (D.byDay.get(d) || {}).fresh || 0) })], layout: layout(range, from, to, { tickformat: ',.3~s' }) };
        }
        const bs = buckets(range, from, to);
        return { traces: [{ type: 'bar', name: 'New depositors', x: bs.map(b => iso(b.d)), y: bs.map(b => b.days.reduce((s, d) => s + ((D.byDay.get(d) || {}).fresh || 0), 0)),
          marker: { color: cssVar('--accent', '#8429FF') } }], layout: layout(range, from, to, { tickformat: ',.3~s' }) };
      },
      describe: (pts, range, m) => (m === 'cum'
        ? FusionChart.when(pts[0].x) + '<div class="hv-big">' + num(pts[0].y) + ' wallets</div>' + FusionChart.row(null, 'New that day', num(pts[0].customdata || 0))
        : head(pts[0].x, range) + '<div class="hv-big">' + num(pts[0].y) + ' new</div>'),
      note(range, m) {
        const [from, to] = span(range, D.actFirst, D.actLast);
        const before = from > D.actFirst ? D.cum[from - 1 - D.actFirst] : 0, now = D.cum[to - D.actFirst];
        return (range === 'all' ? '<b>' + num(now) + '</b> wallets have deposited since ' + date(from, { year: 'numeric' }) + '.'
          : '<b>+' + num(now - before) + '</b> new depositors over the ' + SPANS[range].toLowerCase() + ', ' + num(now) + ' in all.') + (m === 'cum' ? '' : cad(range));
      },
      csv() {
        const rows = [['date', 'depositors_to_date', 'new_depositors']];
        for (let d = D.actFirst; d <= D.actLast; d++) rows.push([iso(d), D.cum[d - D.actFirst], (D.byDay.get(d) || {}).fresh || 0]);
        return rows;
      },
    },
    active: {
      first: () => D.actFirst,
      what: (m) => (m === 'cum' ? 'the line is the wallets that have deposited or withdrawn since the start of the span, each counted once'
        : 'each bar is the wallets that deposited or withdrew, each counted once in its bar'),
      figure(range, m) {
        const [from, to] = span(range, D.actFirst, D.actLast);
        if (m === 'cum') {
          const seen = new Set(), days = daysOf(from, to);
          const y = days.map(d => { const e = D.byDay.get(d); if (e) e.who.forEach(w => seen.add(w)); return seen.size; });
          return { traces: [FusionChart.growth({ type: 'scatter', name: 'Active wallets', x: days.map(iso), y })], layout: layout(range, from, to, { tickformat: ',.3~s' }) };
        }
        const bs = buckets(range, from, to);
        const y = bs.map(b => { const s = new Set(); b.days.forEach(d => { const e = D.byDay.get(d); if (e) e.who.forEach(w => s.add(w)); }); return s.size; });
        return { traces: [{ type: 'bar', name: 'Active wallets', x: bs.map(b => iso(b.d)), y, marker: { color: cssVar('--accent', '#8429FF') } }],
          layout: layout(range, from, to, { tickformat: ',.3~s' }) };
      },
      describe: (pts, range, m) => (m === 'cum' ? FusionChart.when(pts[0].x) : head(pts[0].x, range))
        + '<div class="hv-big">' + num(pts[0].y) + (pts[0].y === 1 ? ' wallet' : ' wallets') + '</div>',
      note(range, m) {
        const [from, to] = span(range, D.actFirst, D.actLast), s = new Set();
        for (let d = from; d <= to; d++) { const e = D.byDay.get(d); if (e) e.who.forEach(w => s.add(w)); }
        return '<b>' + num(s.size) + '</b> wallets deposited or withdrew ' + (range === 'all' ? 'since ' + date(from, { year: 'numeric' }) : 'over the ' + SPANS[range].toLowerCase())
          + '.' + (m === 'cum' ? '' : cad(range));
      },
      csv() {
        const rows = [['date', 'active_wallets', 'deposits', 'withdrawals', 'active_wallets_to_date']];
        const seen = new Set();
        for (let d = D.actFirst; d <= D.actLast; d++) { const e = D.byDay.get(d); if (e) e.who.forEach(w => seen.add(w)); rows.push([iso(d), e ? e.who.size : 0, e ? e.nDep : 0, e ? e.nWd : 0, seen.size]); }
        return rows;
      },
    },
  };

  const plotlyReady = new Promise((resolve, reject) => {
    const tag = $('plotlyJs');
    const settle = () => (window.Plotly ? resolve() : reject(new Error('no Plotly')));
    if (window.Plotly || !tag || tag.dataset.state) return settle();
    tag.addEventListener('load', settle);
    tag.addEventListener('error', () => reject(new Error('no Plotly')));
  });

  const sections = [...document.querySelectorAll('.cp-sec')].map(sec => ({ sec, id: sec.dataset.chart, c: CHARTS[sec.dataset.chart],
    gd: sec.querySelector('.cp-chart'), range: 'all', size: '43', mode: sec.querySelector('.cp-mode button.on').dataset.v }));
  // The per-period button names its period: a day, or a week from a year up.
  const label = (s) => { s.sec.querySelector('.cp-mode button[data-v="per"]').textContent = weekly(s.range) ? 'Per week' : 'Per day'; };

  async function draw(s) {
    if (!D) return;
    s.sec.querySelector('.cp-note').innerHTML = s.c.note(s.range, s.mode);
    const lg = s.sec.querySelector('.cp-legend');
    if (s.c.legend) { lg.hidden = false; lg.innerHTML = s.c.legend().map(([c, l]) => `<span><i style="background:${c}"></i>${UI.esc(l)}</span>`).join(''); }
    try { await plotlyReady; } catch { s.gd.innerHTML = '<div class="ui-empty">The chart library (cdn.plot.ly) did not load.</div>'; return; }
    s.gd.querySelectorAll(':scope > .ui-empty').forEach(n => n.remove());
    const f = s.c.figure(s.range, s.mode);
    await Plotly.react(s.gd, FusionChart.quiet(FusionChart.soft(f.traces)), FusionChart.fit(f.layout, f.traces), CONFIG);
    FusionChart.glide(s.gd, (pts) => s.c.describe(pts, s.range, s.mode));
  }
  const drawAll = () => sections.forEach(draw);

  // ---- Exports ---------------------------------------------------------------
  const SHAPES = { '43': [680, 510], square: [480, 480] };
  async function png(s) {
    if (!D) return;
    await plotlyReady;
    const shape = SHAPES[s.size];
    const w = shape ? shape[0] : s.gd.clientWidth, h = shape ? shape[1] : s.gd.clientHeight;
    const f = FusionChart.inLight(() => s.c.figure(s.range, s.mode));
    const [from] = span(s.range, s.c.first(), D.last);
    const when = s.range === 'all' ? 'All time, since ' + date(from, { year: 'numeric' }) : SPANS[s.range];
    const title = s.sec.querySelector('.cp-title').textContent;
    await FusionChart.png({ data: FusionChart.quiet(FusionChart.soft(f.traces)), layout: f.layout }, {
      width: w, height: h, dots: s.sec.querySelector('.cp-dots').checked,
      title: NAME + ' · ' + title, subtitle: when + ' · ' + s.c.what(s.mode),
      filename: FILE + '-' + s.id + (s.mode === 'cum' ? '-cumulative-' : '-') + s.range + '-' + stamp() + '.png' });
  }
  function csv(s) { if (D) UI.csv(FILE + '-' + s.id + '-daily-' + stamp(), s.c.csv()); }

  // ---- Controls ----------------------------------------------------------------
  function seg(el, on) {
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      on(b.dataset.v);
    });
  }
  for (const s of sections) {
    label(s);
    seg(s.sec.querySelector('.cp-range'), (v) => { s.range = v; label(s); draw(s); });
    seg(s.sec.querySelector('.cp-mode'), (v) => { s.mode = v; draw(s); });
    seg(s.sec.querySelector('.cp-size'), (v) => { s.size = v; });
    s.sec.querySelector('.cp-png').addEventListener('click', () => png(s));
    s.sec.querySelector('.cp-csv').addEventListener('click', () => csv(s));
  }
  window.addEventListener('fusion:theme', drawAll);
  FusionChart.onChange(drawAll);

  // ---- The vaults ----------------------------------------------------------------
  function table() {
    const list = D.vaults.filter(v => (v.now != null ? v.now : (v.ipor && v.ipor.tvl) || 0) >= 1000)
      .map(v => ({ v, tvl: v.now != null ? v.now : v.ipor.tvl, name: (v.ipor && v.ipor.name) || v.address, holders: v.file && v.file.holders ? v.file.holders.total : null }))
      .sort((a, b) => b.tvl - a.tvl);
    $('vaultCount').textContent = list.length;
    $('vaults').querySelector('tbody').innerHTML = list.map(r => `<tr>`
      + `<td><div class="cp-vn"><span class="cp-mk" title="${UI.esc(FusionSelect.chainName(r.v.chain))}">${UI.chain(r.v.chain).replace(/<span>[^<]*<\/span><\/span>$/, '</span>')}</span>`
      + `<a class="nm" href="/explorer/?v=${encodeURIComponent(r.v.address)}&c=${encodeURIComponent(r.v.chain)}" title="${UI.esc(r.name)}">${UI.esc(r.name)}</a></div></td>`
      + `<td>${UI.chain(r.v.chain)}</td><td class="num">${usd(r.tvl)}</td><td class="num">${r.holders != null ? num(r.holders) : '—'}</td></tr>`).join('');
  }

  function method() {
    const gone = D.missing.filter(v => v.ipor && v.ipor.tvl >= 1000);
    $('method').innerHTML = 'The vaults are those the Explorer gives to ' + UI.esc(NAME) + ' (by name, share symbol or the Safe that owns them). '
      + '<b>TVL</b> is each vault\'s total assets, read on-chain once a day, and today the figure IPOR\'s API reports now; a vault\'s stake in another '
      + UI.esc(NAME) + ' vault on its network is taken off, so a dollar a carry trade parks in a lending vault counts once. '
      + '<b>TVM</b>, total value managed, is what the vaults\' markets hold, borrowing included, less the same stakes. '
      + '<b>Depositors</b> are wallets that have ever deposited, <b>Holders</b> the wallets holding shares now, each counted once however many vaults it is in; '
      + 'deposits and withdrawals by other Fusion vaults are left out of these and of the flows, which are valued at the time of each.'
      + (gone.length ? ' Not yet in the history: ' + gone.map(v => UI.esc(v.ipor.name) + ' (' + usd(v.ipor.tvl) + ')').join(', ') + ', with no daily readings so far.' : '');
  }

  // ---- Load ----------------------------------------------------------------------
  load().then((d) => {
    if (!d) { $('body').innerHTML = '<div class="empty-state">No vaults to show yet: the next update of the Explorer\'s files fills this page.</div>'; return; }
    D = d;
    figures();
    table();
    method();
    const updated = () => { if (D.updatedAt) $('status').innerHTML = 'Updated <span class="ago">' + UI.ago(Date.parse(D.updatedAt) / 1000) + '</span>'; };
    updated();
    setInterval(updated, 60000);
    drawAll();
  });
})();
