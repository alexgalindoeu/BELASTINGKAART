// Independent generator for test/fixtures/year_end_bonus_cases.json.
// Usage: node tools/generate_year_end_bonus_fixture.mjs .   (from the repository root)
// The employee contribution with the work bonus (RSZ tables 2026 transcribed below, as in the monthly
// net fixture) and nrs. 53-55 are recomputed here in integer units of 1e-8 EUR (BigInt). Only the
// nr. 57 monthly check reuses the monthly withholding, already matched cent for cent with the
// official FOD simulators.
import fs from 'node:fs';
import vm from 'node:vm';
const root = process.argv[2] ?? '.';
const data = JSON.parse(fs.readFileSync(root + '/web/data/parameters.json', 'utf8'));
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(root + '/web/js/tax-engine.js', 'utf8'), ctx);
const bv = ctx.window.BKTaxEngine.withholding;
const ex = data.payroll.exceptional_pay_withholding, w = data.payroll.professional_withholding;

const U = 100000000n, C = U / 100n;
const D = s => { const t = String(s); const neg = t.startsWith('-'); const [i, f = ''] = t.replace('-', '').split('.');
  const v = BigInt(i) * U + BigInt((f + '00000000').slice(0, 8)); return neg ? -v : v; };
const r = x => { if (x < 0n) return -r(-x); return (x + C / 2n) / C * C; };      // half-up to the cent
const mul = (x, rate) => x * D(rate) / U;                                           // cents x <=8-decimal rate: exact
const out = x => Number(x) / 1e8;
// [from month, luik A t, u, max, slope, luik B t, u, max, slope] (RSZ work-bonus tables 2026, bedienden)
const WB = [['2026-01', '2833.36', '3271.48', '123.00', '0.2807', '2218.73', '2833.36', '165.87', '0.2699'],
  ['2026-03', '2833.36', '3336.98', '123.00', '0.2442', '2218.73', '2833.36', '165.87', '0.2699'],
  ['2026-04', '2880.32', '3336.98', '125.04', '0.2738', '2255.50', '2880.32', '168.62', '0.2699'],
  ['2026-07', '2937.93', '3336.98', '127.54', '0.3196', '2300.62', '2937.93', '171.99', '0.2699'],
  ['2026-09', '2937.93', '3403.62', '127.54', '0.2739', '2300.62', '2937.93', '171.99', '0.2699']];
const luik = (S, t, u, m, a) => { let R = S <= D(t) ? D(m) : S <= D(u) ? D(m) - mul(S - D(t), a) : 0n; if (R < 0n) R = 0n; return r(R); };
// Contribution due for a month with gross G and reference wage S (KB 17.01.2000: cap on the contribution, luik B first).
function due(G, S, month) {
  const full = r(mul(G, '0.1307'));
  const p = WB.filter(x => x[0] <= month).at(-1);
  let A = luik(S, p[1], p[2], p[3], p[4]), B = luik(S, p[5], p[6], p[7], p[8]);
  let short = A + B - full; if (short < 0n) short = 0n;
  const cb = short < B ? short : B; B -= cb; const ca = short - cb < A ? short - cb : A; A -= ca;
  return full - A - B;
}
const pick = (periods, date) => Object.values(periods).find(p => date >= String(p.effective_from) && date <= String(p.effective_to)).value;

const base = { category: 'bedienden', private_sector: true, resident: true, spouse_situation: 'single', piece_rate: false,
  children: 0, children_disabled: 0, dependents_66_care: 0, other_dependents: 0, other_dependents_disabled: 0,
  single_parent: false, self_disabled: false, spouse_disabled: false, both_spouses_66: false };

function expected(inp) {
  const B = D(inp.amount), g = D(inp.normal_monthly_gross), month = inp.pay_date.slice(0, 7);
  const social = due(g + B, g, month) - due(g, g, month);
  const annual = 12n * g;
  const twelfth = r((annual + B) / 12n);
  const fam = Object.fromEntries(Object.keys(base).filter(k => !['category', 'private_sector', 'resident', 'piece_rate'].includes(k)).map(k => [k, inp[k]]));
  const m = bv.compute({ ...fam, gross_monthly: out(twelfth), social_contributions: out(r(mul(twelfth, '0.1307'))) }, pick(w.periods, inp.pay_date));
  const o = { year_end_bonus: out(B), employee_contribution: out(social), annual_normal_gross: out(annual) };
  let wh;
  if (m.withholding === 0) { o.nr57_no_withholding = out(twelfth); wh = 0n; }
  else {
    const v = pick(ex.periods, inp.pay_date);
    const band = v.rates_by_normal_annual_gross.find(b => b.upper == null || annual <= D(b.upper));
    const n = inp.children + inp.children_disabled;
    const lim = n >= 1 ? D(v.child_exemption_limit_by_count[String(n)]) : 0n;
    const exempt = n >= 1 && annual <= lim ? lim - annual : 0n;
    let b = B - social - exempt; if (b < 0n) b = 0n;
    const gross = r(mul(b, band.other));
    let red = 0n;
    if (n >= 1 && n <= 5) { const cr = v.child_reduction[n - 1]; if (annual <= D(cr.max_normal_annual_gross)) red = r(mul(gross, cr.pct)); }
    wh = gross - red;
    Object.assign(o, { rate: band.other, child_exemption: out(exempt), taxable_base: out(b), child_reduction: out(red) });
  }
  o.withholding = out(wh);
  return o;
}

const cases = [];
const push = (name, x) => { const input = { ...base, ...x }; cases.push({ name, input: x, expected: expected(input) }); };
const monthly = [1900, 2070.48, 2218.73, 2300.62, 2500, 2833.36, 2937.93, 3100, 3403.62, 3500, 3821.67, 4991.66, 4991.67, 6500];
const families = [{}, { children: 1 }, { children: 2, spouse_situation: 'spouse_no_income' }, { children: 3 }, { children: 5, children_disabled: 2 },
  { spouse_situation: 'spouse_with_income' }, { children: 1, single_parent: true }];
for (const d of ['2026-06-30', '2026-12-18']) for (const g of monthly) for (const f of families) for (const k of [1, 0.5]) {
  const amount = Math.round(g * k * 100) / 100;
  push(`${d} monthly ${g.toFixed(2)} x${k} ${JSON.stringify(f)}`, { ...f, amount, normal_monthly_gross: g, pay_date: d });
}
// Nr. 54 probes: just under each exemption limit (November table), bonus equal to the wage.
const lim = ex.periods['2026_11'].value.child_exemption_limit_by_count;
for (let n = 1; n <= 12; n++) for (const sp of ['single', 'spouse_with_income']) {
  const g = Math.floor(lim[n] / 12 * 100) / 100 - 40;
  push(`2026-12-18 nr54 probe n=${n} ${sp}`, { children: n, spouse_situation: sp, amount: g, normal_monthly_gross: g, pay_date: '2026-12-18' });
}
fs.writeFileSync(root + '/test/fixtures/year_end_bonus_cases.json', JSON.stringify({
  generator: 'tools/generate_year_end_bonus_fixture.mjs: integer recomputation of the RSZ contribution with work bonus and Bijlage III nrs. 53-55; nr. 57 uses the monthly withholding',
  base, cases }, null, 1) + '\n');
console.log(cases.length, 'cases;', cases.filter(c => 'nr57_no_withholding' in c.expected).length, 'nr. 57;',
  cases.filter(c => c.expected.child_exemption > 0).length, 'nr. 54;', cases.filter(c => c.expected.child_reduction > 0).length, 'nr. 55;',
  cases.filter(c => Math.abs(c.expected.employee_contribution - Math.round(c.input.amount * 13.07) / 100) > 0.011).length, 'with a work-bonus effect');
