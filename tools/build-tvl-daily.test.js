#!/usr/bin/env node
'use strict';
// Tests for the TVL page's daily file. Run: node tools/build-tvl-daily.test.js

const assert = require('assert');
const TvlSeries = require('../tvl-series.js');
const { buildDaily } = require('./build-tvl-daily.js');

let passed = 0;
function test(name, fn) {
  try { fn(); console.log('  PASS  ' + name); passed++; }
  catch (e) { console.log('  FAIL  ' + name + '\n        ' + e.message); process.exitCode = 1; }
}

const D = TvlSeries.MIN_VALID_DAY + 2000;           // some day well after 2021
const iso = (day) => new Date(day * 86400000 + 3600000).toISOString();
const ipor = { updatedAt: iso(D + 3), vaults: [
  { address: '0xA', chain: 'base', tvl: 999 },
  { address: '0xB', chain: 'ethereum', tvl: 50 },     // no snapshots yet: held flat
  { address: '0xC', chain: 'base', tvl: 0 },
] };
const snapshots = { updatedAt: iso(D + 2), vaults: {
  '0xa': { snapshots: [{ day: D, tvlUsd: 100 }, { day: D + 2, tvlUsd: 200 }, { day: D + 1, tvlUsd: 5e12 }] },   // a decimals error mid-way
  '0xc': { snapshots: [{ day: 0, tvlUsd: 7 }] },                                                        // day 0: never resolved
} };

console.log('\nTVL daily');

test('forward-fills each vault to the right edge, per network, dropping impossible points', () => {
  const s = TvlSeries.unpack(buildDaily(ipor, snapshots));
  assert.deepStrictEqual(s.perChain.base.map(p => [p.day - D, p.tvl]), [[0, 100], [1, 100], [2, 200], [3, 200]]);
  assert.deepStrictEqual(s.currentByChain, { base: 200, ethereum: 50 });
});

test('a vault not snapshotted yet is held flat at its API value across the window', () => {
  const s = TvlSeries.unpack(buildDaily(ipor, snapshots));
  assert.deepStrictEqual(s.perChain.ethereum.map(p => p.tvl), [50, 50, 50, 50]);
});

test('keeps a young vault\'s fast growth, and still drops a lone spike', () => {
  const pts = [];
  for (let d = 0; d < 15; d++) pts.push({ day: D + d, tvlUsd: 93 });
  for (let d = 15; d < 20; d++) pts.push({ day: D + d, tvlUsd: 2e6 + d * 5e5 });   // $93 to $11.5M in days
  pts.push({ day: D + 16, tvlUsd: 9e8 });                                         // and one stray glitch
  pts.push({ day: D + 5, tvlUsd: 4e6 });                                          // and one before the growth
  const m = TvlSeries.vaultDailySnapshots({ snapshots: pts });
  assert.strictEqual(m.get(D + 19), 2e6 + 19 * 5e5);
  assert.strictEqual(m.get(D + 15), 2e6 + 15 * 5e5);
  assert.strictEqual(m.get(D + 16), 2e6 + 16 * 5e5);
  assert.strictEqual(m.get(D + 5), 93);
});

test('drops a glitch that lasts a week, when the vault holds little now', () => {
  const pts = [];
  for (let d = 0; d < 40; d++) pts.push({ day: D + d, tvlUsd: 5000 });
  for (let d = 10; d < 17; d++) pts[d] = { day: D + d, tvlUsd: 1e9 };            // Tanken WETH: ~$1B for a week
  const m = TvlSeries.vaultDailySnapshots({ snapshots: pts });
  for (let d = 10; d < 17; d++) assert.ok(!m.has(D + d), 'day ' + d + ' kept');
  assert.strictEqual(m.get(D + 30), 5000);
});

test('pack and unpack give back exactly what buildSeries made', () => {
  const series = TvlSeries.buildSeries({ vaults: ipor.vaults, snapshots: snapshots.vaults, anchorTs: Date.parse(ipor.updatedAt) / 1000 });
  assert.deepStrictEqual(TvlSeries.unpack(TvlSeries.pack(series)), series);
});

test('carries the date of each source', () => {
  const f = buildDaily(ipor, snapshots);
  assert.strictEqual(f.updatedAt, ipor.updatedAt);
  assert.strictEqual(f.snapshotsUpdatedAt, snapshots.updatedAt);
});

console.log(`\n${passed} passed${process.exitCode ? ', some FAILED' : ''}`);
