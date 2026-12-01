// Official data loaded on 2026-12-01: RSZ 2026/4, law of 30.03.1994, autonomy factor, municipal rates.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { matchRates, toYaml } from '../tools/import_gemeentebelasting.mjs';

const read = f => readFile(new URL(f, import.meta.url), 'utf8');
const data = JSON.parse(await read('../web/data/parameters.json'));
const { municipalities } = JSON.parse(await read('../web/data/gemeenten.json'));
const municipal2025 = await read('../params/2025/municipal.yaml');
const bb = data.payroll.special_social_security_contribution;

test('employee rate 13.07% is confirmed for 2026 from the law, with the RSZ as confirmation', () => {
  const r = data.social_security.employee_contribution.rate;
  assert.equal(r.value, 0.1307);
  assert.equal(r.status, 'confirmed');
  assert.equal(Math.round((7.5 + 1.15 + 0.87 + 3.55) * 100) / 100, 13.07);
  assert.match(r.source_url, /ejustice\.just\.fgov\.be/);
  assert.deepEqual([r.effective_from, r.effective_to], ['2026-01-01', '2026-12-31']);
});

test('only quarter 2026/4 may use the moving `latest` RSZ address', () => {
  const moving = [];
  (function walk(n, p) {
    if (!n || typeof n !== 'object') return;
    if (typeof n.source_url === 'string' && n.source_url.includes('/latest/')) moving.push(p);
    for (const [k, v] of Object.entries(n)) walk(v, p ? p + '.' + k : k);
  })({ s: data.social_security, p: data.payroll }, '');
  assert.deepEqual(moving.sort(), ['p.special_social_security_contribution.periods.2026_q4', 's.employee_contribution.work_bonus.periods.2026_10']);
});

test('legal monthly schedule: one third of the RSZ quarterly amounts and continuous at the limits', () => {
  const l = bb.legal_monthly_schedule;
  assert.equal(l.status, 'confirmed');
  for (const [cat, bands] of Object.entries(l.value)) {
    const q = bb.periods['2026_q4'].value.quarterly[cat];
    assert.equal(bands.length, q.length, cat);
    bands.forEach((b, i) => {
      assert.ok(Math.abs(3 * b.fixed - q[i].fixed) < 1e-9, `${cat} ${i}`);
      assert.equal(b.rate ?? null, q[i].rate ?? null);
      assert.equal(b.rate_above_monthly ?? null, q[i].rate_above_monthly ?? null);
      if (b.maximum) assert.ok(Math.abs(3 * b.maximum - q[i].maximum) < 1e-9);
      if (b.minimum) assert.ok(Math.abs(3 * b.minimum - q[i].minimum) < 1e-9);
    });
    for (let i = 0; i + 1 < bands.length; i++) {
      const b = bands[i], next = bands[i + 1];
      if (b.rate && b.rate_up_to_monthly) {
        const top = b.fixed + b.rate * (b.rate_up_to_monthly - b.rate_above_monthly);
        assert.ok(Math.abs(top - next.fixed) < 0.01, `${cat} ${i}: ${top} vs ${next.fixed}`);
      }
    }
  }
});

test('the net result stays blocked: both methods are still provisional', () => {
  assert.equal(bb.method.status, 'provisional');
  assert.equal(data.social_security.employee_contribution.work_bonus.method.status, 'provisional');
  assert.equal(data.calculation_status, 'blocked_until_all_required_parameters_confirmed');
});

test('regional and municipal parameters for assessment year 2027: factor confirmed, Flemish rate provisional, municipal rates pending', () => {
  assert.equal(data.regional.autonomy_factor.value, 0.24957);
  assert.equal(data.regional.autonomy_factor.status, 'confirmed');
  assert.equal(data.regional.flemish_surcharge.status, 'provisional');
  assert.equal(data.regional.flemish_surcharge.value, Math.round(0.24957 / (1 - 0.24957) * 1e5) / 1e5);
  assert.equal(data.municipal.rates_list.status, 'pending');
  assert.equal(data.municipal.rates_list.value, null);
  // The keys read by the engine and by the map must not exist.
  assert.equal(data.municipal.aanvullende_gemeentebelasting, undefined);
  assert.equal(data.municipal_surcharge, undefined);
});

test('assessment year 2026 rates: all 565 municipalities, separate year, never in the browser dataset', () => {
  const rows = [...municipal2025.matchAll(/^ {6}'(\d{5})': ([\d.]+) #/gm)];
  assert.equal(rows.length, 565);
  assert.deepEqual(rows.map(r => r[1]).sort(), municipalities.map(m => m.nis).sort());
  assert.ok(rows.every(r => /^\d(\.\d)?$/.test(r[2])));
  const rate = nis => Number(rows.find(r => r[1] === nis)[2]);
  assert.equal(rate('31043'), 0);    // Knokke-Heist
  assert.equal(rate('33016'), 9);    // Mesen
  assert.equal(rate('46021'), 7.5);  // Sint-Niklaas
  assert.equal(rate('62093'), 8.5);  // Saint-Nicolas (Liège), same name in French
  assert.match(municipal2025, /income_year: 2025\n\s+assessment_year: 2026\n\s+effective_from/);
  assert.match(municipal2025, /source_url: https:\/\/fin\.belgium\.be\//);
  assert.ok(!JSON.stringify(data).includes('"31043"'));
});

test('the importer rejects unknown, repeated, missing and badly rounded rows', () => {
  const two = [
    { nis: '46021', name_nl: 'Sint-Niklaas', name_fr: 'Saint-Nicolas', region: 'flanders', official_languages: ['nl'] },
    { nis: '62093', name_nl: 'Saint-Nicolas', name_fr: 'Saint-Nicolas', region: 'wallonia', official_languages: ['fr'] }];
  const ok = [{ A: 'Sint-Niklaas', B: '8.3000000000000007' }, { A: 'Saint-Nicolas', B: '0' }];
  assert.deepEqual([...matchRates(ok, two)], [['46021', 8.3], ['62093', 0]]);
  assert.throws(() => matchRates([...ok, { A: 'Narnia', B: '1' }], two), /Unknown municipality/);
  assert.throws(() => matchRates([...ok, ok[0]], two), /listed twice/);
  assert.throws(() => matchRates(ok.slice(0, 1), two), /without a rate/);
  for (const B of ['7.35', '-1', 'x', '', null])
    assert.throws(() => matchRates([{ A: 'Sint-Niklaas', B }, ok[1]], two), /Invalid rate/, String(B));
  assert.match(toYaml({ rates: matchRates(ok, two), municipalities: two, assessmentYear: 2026, retrieved: '2026-12-01',
    pageUrl: 'https://fin.belgium.be/x', fileName: 'x-2026.xlsx', sha256: 'abc' }), /income_year: 2025/);
});
