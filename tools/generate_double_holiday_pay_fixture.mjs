// Independent generator for test/fixtures/double_holiday_pay_cases.json.
// Usage: node tools/generate_double_holiday_pay_fixture.mjs .   (from the repository root)
// Nrs. 53-55 and the 13,07 % deduction are recomputed here in integer cents (BigInt), straight from
// params/2026/*.yaml read as text-parsed JSON; only the nr. 57 monthly check reuses the monthly
// withholding (already matched cent for cent with the official FOD simulators).
import fs from 'node:fs';
import vm from 'node:vm';
const root = process.argv[2];
const data = JSON.parse(fs.readFileSync(root + '/web/data/parameters.json', 'utf8'));
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(root + '/web/js/tax-engine.js', 'utf8'), ctx);
const bv = ctx.window.BKTaxEngine.withholding;
const ex = data.payroll.exceptional_pay_withholding, w = data.payroll.professional_withholding;

const scaled = (x, d) => BigInt(Math.round(x * 10 ** d));            // exact decimal -> integer
const divHalfUp = (n, d) => (n >= 0n ? (2n * n + d) / (2n * d) : -((2n * -n + d) / (2n * d)));
const eur = c => Number(c) / 100;
const RATE = scaled(0.1307, 4);                                       // 1307 / 10000

const base = { category: 'bedienden', private_sector: true, resident: true, spouse_situation: 'single',
  children: 0, children_disabled: 0, dependents_66_care: 0, other_dependents: 0, other_dependents_disabled: 0,
  single_parent: false, self_disabled: false, spouse_disabled: false, both_spouses_66: false };

function bvPeriodValue(date) {
  for (const p of Object.values(w.periods)) if (date >= String(p.effective_from) && date <= String(p.effective_to)) return p.value;
  throw new Error('no withholding period ' + date);
}
function exValue(date) {
  for (const p of Object.values(ex.periods)) if (date >= String(p.effective_from) && date <= String(p.effective_to)) return p.value;
  throw new Error('no exceptional period ' + date);
}

function expected(inp) {
  const A = scaled(inp.amount, 2), M = scaled(inp.normal_monthly_gross, 2);
  const social = divHalfUp(RATE * A, 10000n);
  const annual = 12n * M;                                              // already whole cents
  const twelfth = divHalfUp(annual + A, 12n);
  const twSocial = divHalfUp(RATE * twelfth, 10000n);
  const fam = Object.fromEntries(Object.entries(inp).filter(([k]) => k in base && !['category', 'private_sector', 'resident'].includes(k)));
  const m = bv.compute({ ...fam, gross_monthly: eur(twelfth), social_contributions: eur(twSocial) }, bvPeriodValue(inp.pay_date));
  const out = { double_holiday_pay: eur(A), special_employee_deduction: eur(social), annual_normal_gross: eur(annual) };
  let wh;
  if (m.withholding === 0) { out.nr57_no_withholding = eur(twelfth); wh = 0n; }
  else {
    const v = exValue(inp.pay_date);
    let band; for (const b of v.rates_by_normal_annual_gross) if (b.upper == null || annual <= scaled(b.upper, 2)) { band = b; break; }
    const R = scaled(band.holiday_pay, 4);
    const n = inp.children + inp.children_disabled;
    const lim = n >= 1 ? scaled(v.child_exemption_limit_by_count[String(n)], 2) : 0n;
    const exempt = n >= 1 && annual <= lim ? lim - annual : 0n;
    let b = A - social - exempt; if (b < 0n) b = 0n;
    const gross = divHalfUp(R * b, 10000n);
    let red = 0n;
    if (n >= 1 && n <= 5) { const cr = v.child_reduction[n - 1];
      if (annual <= scaled(cr.max_normal_annual_gross, 2)) red = divHalfUp(gross * scaled(cr.pct, 3), 1000n); }
    wh = gross - red;
    Object.assign(out, { rate: band.holiday_pay, child_exemption: eur(exempt), taxable_base: eur(b), child_reduction: eur(red) });
  }
  out.withholding = eur(wh);
  out.net = eur(A - social - wh);
  return out;
}

const cases = [];
const monthly = [850, 889.58, 889.59, 1100, 1138.33, 1138.34, 1500, 1736.67, 1965, 2195.18, 2400, 2652.5, 2886.66, 2886.67,
  3500, 3821.66, 3821.67, 4991.66, 4991.67, 6500, 7200, 7800];
const dates = ['2026-05-29', '2026-11-30'];
const families = [{}, { children: 1 }, { children: 2 }, { children: 3, spouse_situation: 'spouse_no_income' }, { children: 4 },
  { children: 5, children_disabled: 3 }, { children: 2, children_disabled: 1 }, { children: 6 }, { children: 10 }, { children: 8, children_disabled: 4 }, { spouse_situation: 'spouse_with_income' }, { other_dependents: 1, single_parent: true, children: 1 }];
for (const d of dates) for (const g of monthly) for (const f of families) {
  const amount = Math.round(g * 0.92 * 100) / 100;                     // a realistic share; any amount works
  const input = { ...base, ...f, amount, normal_monthly_gross: g, pay_date: d };
  cases.push({ name: `${d} monthly ${g.toFixed(2)} ${JSON.stringify(f)}`, input: { ...f, amount, normal_monthly_gross: g, pay_date: d }, expected: expected(input) });
}
// Half-cent edges of the 13,07 % deduction and the base.
for (const amount of [1000, 3825.24, 3825.25, 0.01, 12345.67]) {
  const input = { ...base, amount, normal_monthly_gross: 3500, pay_date: '2026-06-30' };
  cases.push({ name: `2026-06-30 monthly 3500.00 amount ${amount}`, input: { amount, normal_monthly_gross: 3500, pay_date: '2026-06-30' }, expected: expected(input) });
}
// Nr. 54 is reachable only when the twelfth including the holiday pay gives a withholding: probe just
// under each exemption limit with large amounts, both periods, single and spouse with income.
for (const [d, key] of [['2026-05-29', '2026_01'], ['2026-11-30', '2026_11']]) {
  const lim = ex.periods[key].value.child_exemption_limit_by_count;
  for (let n = 1; n <= 12; n++) for (const sp of ['single', 'spouse_with_income']) for (const k of [2, 4, 8]) {
    const g = Math.floor(lim[n] / 12 * 100) / 100 - 40;
    const amount = Math.round(g * k * 100) / 100;
    const f = { children: n, spouse_situation: sp };
    const input = { ...base, ...f, amount, normal_monthly_gross: g, pay_date: d };
    cases.push({ name: `${d} nr54 probe n=${n} ${sp} x${k}`, input: { ...f, amount, normal_monthly_gross: g, pay_date: d }, expected: expected(input) });
  }
}
fs.writeFileSync(root + '/test/fixtures/double_holiday_pay_cases.json', JSON.stringify({
  generator: 'independent integer-cent recomputation of Bijlage III nrs. 53-55 and the RSZ 13,07 % deduction; nr. 57 uses the monthly withholding',
  base, cases }, null, 1) + '\n');
console.log(cases.length, 'cases;', cases.filter(c => 'nr57_no_withholding' in c.expected).length, 'nr. 57;',
  cases.filter(c => c.expected.child_exemption > 0).length, 'with nr. 54 exemption;', cases.filter(c => c.expected.child_reduction > 0).length, 'with nr. 55 reduction');
