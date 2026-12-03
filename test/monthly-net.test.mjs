// Monthly net wage of one profile (R/12_monthly_net.R and BKTaxEngine.monthlyNet): internal only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../web/js/tax-engine.js', import.meta.url), 'utf8');
const context = { window: {} };
vm.runInNewContext(source, context);
const engine = context.window.BKTaxEngine;
const calc = engine.monthlyNet.calculate;
const fx = JSON.parse(await readFile(new URL('./fixtures/monthly_net_cases.json', import.meta.url), 'utf8'));
const data = JSON.parse(await readFile(new URL('../web/data/parameters.json', import.meta.url), 'utf8'));
const inputOf = c => ({ ...fx.base, gross_monthly: c.gross_monthly, wage_month: c.wage_month, pay_date: c.pay_date, ...(c.family ?? {}) });
const sample = { ...inputOf(fx.cases.find(c => c.name === '2026-12 paid 2026-12-31 gross 3500.00')) };
const internal = (x = {}) => ({ ...sample, allow_provisional: true, ...x });

test('JS matches the independent fixture to the cent, step by step', () => {
  assert.ok(fx.cases.length >= 1000);
  for (const c of fx.cases) {
    const r = calc({ ...inputOf(c), allow_provisional: true }, data);
    assert.equal(r.status, 'provisional', c.name);
    const got = Object.fromEntries(r.steps.map(s => [s.id, s.value]));
    for (const [k, e] of Object.entries(c.expected)) assert.ok(Math.abs(got[k] - e) < 1e-9, `${c.name} ${k}: ${got[k]} != ${e}`);
    assert.equal(r.net, got.net);
    const back = got.employee_contribution + got.withholding + got.special_contribution + got.net;
    assert.ok(Math.abs(back - c.gross_monthly) < 1e-6, c.name + ' adds up to the gross');
  }
});

test('the public call is blocked without any amount, and only the special-contribution method is missing', () => {
  const r = calc(sample, data);
  assert.equal(r.status, 'blocked');
  assert.equal(r.net, null);
  assert.equal(r.steps.length, 0);
  assert.deepEqual([...r.missing], ['special contribution method']);
  for (const v of [false, 'yes', 1, undefined]) assert.equal(calc({ ...sample, allow_provisional: v }, data).status, 'blocked');
  assert.equal(engine.calculate().status, 'blocked');
});

test('ordinary contribution rounds half a cent upward (cases by Codex; 3050 x 13,07 % = 398,635)', () => {
  for (const [gross, expected] of [[1187.04, 155.15], [2015, 263.36], [3049.99, 398.63], [3050, 398.64], [3050.01, 398.64]]) {
    const r = calc(internal({ gross_monthly: gross }), data);
    assert.equal(r.steps.find(s => s.id === 'contribution_before_bonus').value, expected, String(gross));
  }
});

test('a pending parameter blocks even the internal call; everything confirmed gives "confirmed"', () => {
  const paths = [p => p.social_security.employee_contribution.rate, p => p.social_security.employee_contribution.amount_rounding,
    p => p.social_security.employee_contribution.work_bonus.method_full_month_bediende,
    p => p.social_security.employee_contribution.work_bonus.periods['2026_10'],
    p => p.payroll.professional_withholding.method, p => p.payroll.professional_withholding.periods['2026_11'],
    p => p.payroll.special_social_security_contribution.method_individual_constant_quarter,
    p => p.payroll.special_social_security_contribution.legal_monthly_schedule,
    p => p.payroll.special_social_security_contribution.periods['2026_q4']];
  for (const get of paths) {
    const p = structuredClone(data);
    get(p).status = 'pending'; get(p).value = null;
    const r = calc(internal(), p);
    assert.equal(r.status, 'blocked', get);
    assert.equal(r.net, null);
    assert.equal(r.missing.length, 1, get);
  }
  const all = structuredClone(data);
  for (const get of paths) get(all).status = 'confirmed';
  const r = calc(sample, all);
  assert.equal(r.status, 'confirmed');
  assert.equal(r.net, 2408.87);
  assert.equal(calc(internal(), {}).status, 'blocked');
});

test('any other profile is not modelled, and an absent field is not assumed', () => {
  const bad = { region: 'brussels', category: 'arbeiders', spouse_situation: 'spouse_pension_le_579', joint_assessment: true, spouse_income_kind: 'pension',
    children: -1, children_disabled: 0.5, dependents_66_care: '1', other_dependents: null, other_dependents_disabled: NaN, single_parent: 'no', self_disabled: 0, full_time: false,
    full_month: false, constant_quarter: false, single_employer: false, private_sector: false, resident: false, payment_type: 'holiday_pay',
    wage_month: '2027-01', group_insurance_contributions: 10, overtime_hours: 1, other_deductions: 5, benefits_in_kind: 5 };
  for (const [k, v] of Object.entries(bad)) {
    const r = calc(internal({ [k]: v }), data);
    assert.equal(r.status, 'not_modelled', k);
    assert.equal(r.net, null);
  }
  for (const k of Object.keys(fx.base)) { const i = internal(); delete i[k]; assert.equal(calc(i, data).status, 'not_modelled', k); }
  assert.equal(calc(internal({ pay_date: '2027-01-04' }), data).status, 'blocked'); // no 2027 withholding rules
  const invalidDate = calc(internal({ pay_date: '2026-02-31' }), data);
  assert.equal(invalidDate.status, 'blocked');
  assert.equal(invalidDate.net, null);
  assert.ok(invalidDate.missing.includes('withholding period'));
});

test('couples: definition of the spouse, excluded wages and the joint method', () => {
  const W = { spouse_situation: 'spouse_with_income', joint_assessment: true, spouse_income_kind: 'work' };
  for (const x of [{ joint_assessment: false }, { spouse_income_kind: 'pension' }, { spouse_income_kind: 'none' }])
    assert.equal(calc(internal({ ...W, ...x }), data).status, 'not_modelled', JSON.stringify(x));
  for (const [g, s] of [[1945.37, 'provisional'], [1945.38, 'not_modelled'], [2000, 'not_modelled'], [2045.37, 'not_modelled'], [2045.38, 'provisional']])
    assert.equal(calc(internal({ ...W, gross_monthly: g }), data).status, s, String(g));
  const r = calc({ ...sample, ...W }, data);
  assert.equal(r.status, 'blocked');
  assert.deepEqual([...r.missing], ['special contribution method']);
  const p = structuredClone(data);
  p.payroll.special_social_security_contribution.method_joint_constant_quarter = { status: 'pending', value: null };
  assert.equal(calc(internal(W), p).status, 'blocked');
  assert.equal(calc(internal(), p).status, 'provisional'); // the single profile does not depend on it
  assert.throws(() => calc(internal({ children: 1, children_disabled: 2 }), data), /cannot exceed/);
  assert.throws(() => calc(internal({ ...W, single_parent: true, children: 1 }), data), /single_parent/);
});

test('a lower withholding never lowers the net: children, and one earner against two', () => {
  for (const g of [2500, 3500, 6000]) {
    let prev = -1;
    for (let n = 0; n <= 9; n++) { const r = calc(internal({ gross_monthly: g, children: n }), data); assert.ok(r.net >= prev); prev = r.net; }
  }
});

test('invalid amounts are rejected', () => {
  for (const g of [0, -1, NaN, Infinity, '3500', null, 3500.001]) assert.throws(() => calc(internal({ gross_monthly: g }), data), /gross_monthly/);
  assert.throws(() => calc(internal({ pay_date: undefined }), data), /pay_date/);
});

test('net rises with gross, except where the tables themselves phase out the work bonus', () => {
  let prev = 0;
  for (let g = 1500; g <= 8000; g += 25) {
    const r = calc(internal({ gross_monthly: g }), data);
    assert.ok(r.net > prev, `${g}: ${r.net} <= ${prev}`);
    prev = r.net;
  }
});

test('no page or script of the website uses the monthly net engine', async () => {
  const root = new URL('../web/', import.meta.url);
  async function walk(dir) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const u = new URL(e.name + (e.isDirectory() ? '/' : ''), dir);
      if (e.isDirectory()) { await walk(u); continue; }
      if (!/\.(js|html)$/.test(e.name) || e.name === 'tax-engine.js') continue;
      const s = await readFile(u, 'utf8');
      assert.doesNotMatch(s, /monthlyNet|exceptionalPay|allow_provisional/, u.pathname);
    }
  }
  await walk(root);
});
