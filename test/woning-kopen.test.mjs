// Home purchase in the three regions: web/js/woning-kopen.js against an independent fixture
// (mirror of tests/testthat/test-home-purchase.R) and the generated pages against the function.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { WEB } from '../tools/lib/pages.mjs';
import { buildAll } from '../tools/build_woning_kopen.mjs';
import { K, DATA, PRICES, BASE, SLUG, EVEN, priceSlug } from '../tools/lib/woning-kopen-model.mjs';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/home_purchase_cases.json', import.meta.url), 'utf8'));
const read = route => readFileSync(path.join(WEB, route, 'index.html'), 'utf8');
const text = html => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('JS matches the independent fixture in the three regions', () => {
  assert.ok(fixture.cases.length >= 140);
  for (const c of fixture.cases) {
    const r = K.duty(c.price, c.region, c.only_own_home, DATA);
    assert.equal(r.status, 'confirmed');
    assert.equal(r.duty, c.duty, JSON.stringify(c));
  }
});

test('an unconfirmed rule blocks its region and bad input fails', () => {
  const p = structuredClone({ wonen: DATA.wonen, aankoop: DATA.aankoop });
  p.aankoop.wallonia_reduced_rate.status = 'provisional';
  assert.equal(K.duty(300000, 'wallonia', true, p).status, 'blocked');
  assert.equal(K.duty(300000, 'flanders', true, p).status, 'confirmed');
  for (const v of [0, -1, 1.5, NaN, '300000', null]) assert.throws(() => K.duty(v, 'flanders', true, DATA), /price/);
  assert.throws(() => K.duty(1000, 'luxembourg', true, DATA), /region/);
  assert.throws(() => K.duty(1000, 'flanders', undefined, DATA), /onlyOwnHome/);
});

test('prices are read in Belgian notation and anything else is refused', () => {
  for (const [s, n] of [['300000', 300000], ['300.000', 300000], ['300 000 €', 300000], ['1.250.000,60', 1250001], ['99,4', 99]]) assert.equal(K.readPrice(s), n, s);
  for (const s of ['', '0', '-5', '300,000', '3.00', 'abc', '1e6', '30.0000', '999999999999']) assert.equal(K.readPrice(s), null, s);
});

test('the break-even prices on the pages are exact', () => {
  for (const r of ['flanders', 'wallonia']) {
    assert.ok(K.duty(EVEN[r], 'brussels', true, DATA).duty <= K.duty(EVEN[r], r, true, DATA).duty, r);
    assert.ok(K.duty(EVEN[r] + 1, 'brussels', true, DATA).duty > K.duty(EVEN[r] + 1, r, true, DATA).duty, r);
  }
});

test('the generated pages are committed and every price page states the six amounts', () => {
  const files = buildAll();
  assert.equal(files.size, 2 * (5 + PRICES.length));
  for (const [rel, html] of files) assert.equal(readFileSync(path.join(WEB, rel), 'utf8'), html, rel + ': npm run build:woning-kopen');
  for (const p of PRICES) for (const lang of ['nl', 'fr']) {
    const html = read(BASE[lang] + priceSlug(p, lang));
    const cells = [...html.match(/<tbody>[\s\S]*?<\/tbody>/)[0].matchAll(/<td class="num">([^<]*)</g)].map(m => m[1]);
    assert.deepEqual(cells, [...K.REGIONS].flatMap(r => [true, false].map(own => K.euro(K.duty(p, r, own, DATA).duty))), `${lang} ${p}`);
  }
});

test('the 3 % for 2027 is shown only as an announcement and never used by the calculator', () => {
  assert.equal(DATA.wonen.announced_reduced_rate_2027.status, 'provisional', 'confirmed: rewrite the 2027 pages and the calculator');
  for (const [lang, word] of [['nl', /aangekondigd/], ['fr', /annoncé/]]) assert.match(text(read(BASE[lang] + SLUG.y2027[lang])), word);
  for (const lang of ['nl', 'fr']) {
    const html = read(BASE[lang]);
    assert.doesNotMatch(html.match(/<script type="application\/json" id="wk-data">([\s\S]*?)<\/script>/)[1], /announced/);
  }
});
