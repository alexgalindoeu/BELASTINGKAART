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

// --- Internal engine for the double holiday pay (BKTaxEngine.exceptionalPay), never used by a page.
const vm = await import('node:vm');
const ctx = { window: {} };
vm.runInNewContext(await readFile(new URL('../web/js/tax-engine.js', import.meta.url), 'utf8'), ctx);
const dhp = ctx.window.BKTaxEngine.exceptionalPay.doubleHolidayPay;
const fxd = JSON.parse(await readFile(new URL('./fixtures/double_holiday_pay_cases.json', import.meta.url), 'utf8'));
const dIn = (c, x = {}) => ({ ...fxd.base, ...c.input, ...x });
const dSample = fxd.cases.find(c => c.name.startsWith('2026-11-30 monthly 3500.00 {}'));

test('double holiday pay: JS matches the independent fixture to the cent, step by step', () => {
  assert.ok(fxd.cases.length >= 600);
  for (const k of ['nr57_no_withholding', 'child_exemption', 'child_reduction'])
    assert.ok(fxd.cases.some(c => c.expected[k] > 0), 'fixture covers ' + k);
  for (const c of fxd.cases) {
    const r = dhp(dIn(c, { allow_provisional: true }), data);
    assert.equal(r.status, 'provisional', c.name);
    const got = Object.fromEntries(r.steps.map(s => [s.id, s.value]));
    assert.deepEqual(Object.keys(got).sort(), Object.keys(c.expected).sort(), c.name);
    for (const [k, e] of Object.entries(c.expected)) assert.ok(Math.abs(got[k] - e) < 1e-9, `${c.name} ${k}: ${got[k]} != ${e}`);
    assert.ok(Math.abs(got.special_employee_deduction + got.withholding + got.net - c.input.amount) < 1e-6, c.name + ' adds up');
  }
});

test('double holiday pay: sample 3500/month, 3220 holiday pay', () => {
  assert.deepEqual(dSample.expected, { double_holiday_pay: 3220, special_employee_deduction: 420.85, annual_normal_gross: 42000,
    rate: 0.4239, child_exemption: 0, taxable_base: 2799.15, child_reduction: 0, withholding: 1186.56, net: 1612.59 });
});

test('double holiday pay: the public call is blocked only by the provisional method', () => {
  const r = dhp(dIn(dSample), data);
  assert.equal(r.status, 'blocked'); assert.equal(r.net, null); assert.equal(r.steps.length, 0);
  assert.deepEqual([...r.missing], ['exceptional pay method']);
  const ok = structuredClone(data); ok.payroll.exceptional_pay_withholding.method.status = 'confirmed';
  const c = dhp(dIn(dSample), ok);
  assert.equal(c.status, 'confirmed'); assert.equal(c.net, 1612.59);
  for (const [path, label] of [[['social_security', 'employee_contribution', 'double_holiday_pay_deduction'], 'double holiday pay deduction'],
    [['payroll', 'exceptional_pay_withholding', 'periods', '2026_11'], 'exceptional pay period']]) {
    const x = structuredClone(data); path.reduce((o, k) => o[k], x).status = 'pending';
    assert.ok(dhp(dIn(dSample, { allow_provisional: true }), x).missing.includes(label), label);
  }
  assert.equal(dhp(dIn(dSample, { allow_provisional: true, pay_date: '2027-01-04' }), data).status, 'blocked');
});

test('double holiday pay: other profiles are not modelled and bad amounts throw', () => {
  for (const [k, v] of [['category', 'arbeiders'], ['private_sector', false], ['resident', false], ['spouse_situation', 'x'],
    ['children', -1], ['children', 1.5], ['single_parent', 'no'], ['children', 13], ['children_disabled', 2]])
    assert.equal(dhp(dIn(dSample, { allow_provisional: true, [k]: v }), data).status, 'not_modelled', k);
  for (const k of ['amount', 'normal_monthly_gross']) for (const v of [0, -1, NaN, Infinity, '3220', 3220.001])
    assert.throws(() => dhp(dIn(dSample, { [k]: v }), data), new RegExp(k));
});

// --- Year-end bonus: employee contribution and withholding only (BKTaxEngine.exceptionalPay.yearEndBonusWithholding).
const yeb = ctx.window.BKTaxEngine.exceptionalPay.yearEndBonusWithholding;
const fxy = JSON.parse(await readFile(new URL('./fixtures/year_end_bonus_cases.json', import.meta.url), 'utf8'));
const yIn = (c, x = {}) => ({ ...fxy.base, ...c.input, ...x });
const ySample = fxy.cases.find(c => c.name === '2026-12-18 monthly 3500.00 x1 {}');

test('year-end bonus: JS matches the independent fixture to the cent, step by step', () => {
  assert.ok(fxy.cases.length >= 400);
  assert.ok(fxy.cases.some(c => 'nr57_no_withholding' in c.expected) && fxy.cases.some(c => c.expected.child_reduction > 0));
  assert.ok(fxy.cases.some(c => Math.abs(c.expected.employee_contribution - Math.round(c.input.amount * 13.07) / 100) > 0.011), 'work-bonus effect covered');
  for (const c of fxy.cases) {
    const r = yeb(yIn(c, { allow_provisional: true }), data);
    assert.equal(r.status, 'provisional', c.name);
    const got = Object.fromEntries(r.steps.map(s => [s.id, s.value]));
    assert.deepEqual(Object.keys(got).sort(), Object.keys(c.expected).sort(), c.name);
    for (const [k, e] of Object.entries(c.expected)) assert.ok(Math.abs(got[k] - e) < 1e-9, `${c.name} ${k}: ${got[k]} != ${e}`);
    assert.equal(r.withholding, got.withholding); assert.equal(r.employee_contribution, got.employee_contribution);
    assert.equal(r.net, undefined, 'no net while the special contribution is pending');
  }
});

test('year-end bonus: sample 3500/month, the "other" column of nr. 53', () => {
  assert.deepEqual(ySample.expected, { year_end_bonus: 3500, employee_contribution: 457.45, annual_normal_gross: 42000, rate: 0.4644,
    child_exemption: 0, taxable_base: 3042.55, child_reduction: 0, withholding: 1412.96 });
});

test('year-end bonus: blocked to the public; the special contribution of the quarter is pending', () => {
  const r = yeb(yIn(ySample), data);
  assert.equal(r.status, 'blocked'); assert.equal(r.withholding, null);
  assert.deepEqual([...r.missing], ['year-end bonus contribution', 'exceptional pay method']);
  const sp = data.payroll.special_social_security_contribution.method_non_constant_quarter;
  assert.equal(sp.status, 'pending'); assert.equal(sp.value, null);
  const ec = data.social_security.employee_contribution.year_end_bonus;
  assert.equal(ec.value.subject_to_ordinary_contribution, true); assert.equal(ec.value.work_bonus_reference_wage_excludes_bonus_up_to_S, true);
});

test('year-end bonus: other cases are not modelled and bad amounts throw', () => {
  for (const [k, v] of [['piece_rate', true], ['piece_rate', undefined], ['category', 'arbeiders'], ['children', -1], ['children_disabled', 1]])
    assert.equal(yeb(yIn(ySample, { allow_provisional: true, [k]: v }), data).status, 'not_modelled', k);
  assert.equal(yeb(yIn(ySample, { allow_provisional: true, amount: 3500.01 }), data).status, 'not_modelled', 'bonus above S');
  for (const k of ['amount', 'normal_monthly_gross']) for (const v of [0, -1, NaN, '3500', 3500.001])
    assert.throws(() => yeb(yIn(ySample, { [k]: v }), data), new RegExp(k));
});
