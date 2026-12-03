// Withholding on exceptional pay (holiday pay, year-end bonus): Bijlage III nrs. 53-57, 2026.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const data = JSON.parse(await readFile(new URL('../web/data/parameters.json', import.meta.url), 'utf8'));
const ex = data.payroll.exceptional_pay_withholding;

test('nr. 53: rates by annual normal gross pay, holiday pay below the other allowances', () => {
  for (const k of ['2026_01', '2026_11']) {
    const r = ex.periods[k].value.rates_by_normal_annual_gross;
    assert.deepEqual(r.map(x => x.upper), [10675, 13660, 17375, 20840, 23580, 26340, 31830, 34640, 45860, 59900, null], k);
    assert.deepEqual(r.map(x => x.holiday_pay), [0, .1917, .212, .2625, .313, .3433, .3634, .3937, .4239, .4744, .535]);
    assert.deepEqual(r.map(x => x.other), [0, .2322, .2523, .3028, .3533, .3836, .4038, .4341, .4644, .5148, .535]);
    for (let i = 1; i < r.length; i++) {
      assert.ok(r[i].holiday_pay > r[i - 1].holiday_pay && r[i].other >= r[i - 1].other, `${k} band ${i}`);
      if (r[i].upper !== null) assert.ok(r[i].holiday_pay < r[i].other);
    }
    assert.equal(ex.periods[k].value.piece_rate_year_end_bonus_flat, 0.1615);
  }
});

test('nr. 54 changes on 1 November 2026, nr. 55 does not', () => {
  const jan = ex.periods['2026_01'], nov = ex.periods['2026_11'];
  assert.deepEqual([jan.effective_from, jan.effective_to, nov.effective_from, nov.effective_to], ['2026-01-01', '2026-10-31', '2026-11-01', '2026-12-31']);
  assert.deepEqual(Object.values(jan.value.child_exemption_limit_by_count), [18858, 22470, 28960, 36200, 43440, 50680, 57920, 65160, 72400, 79640, 86880, 94120]);
  assert.deepEqual(Object.values(nov.value.child_exemption_limit_by_count), [19543, 22750, 29060, 36130, 43200, 50270, 57340, 64410, 71480, 78550, 85620, 92690]);
  assert.deepEqual(jan.value.child_reduction, nov.value.child_reduction);
  assert.deepEqual(nov.value.child_reduction.map(x => [x.children, x.pct, x.max_normal_annual_gross]),
    [[1, .075, 28940], [2, .2, 28940], [3, .35, 31835], [4, .55, 37625], [5, .75, 40520]]);
});

test('the method stays provisional: the base of the rate is not defined by Bijlage III', () => {
  assert.equal(ex.method.status, 'provisional');
  assert.equal(ex.method.value.normal_annual_gross_definition, null);
  assert.equal(ex.method.value.base_after_social_withholdings, null);
  assert.equal(data.calculation_status, 'blocked_until_all_required_parameters_confirmed');
});
