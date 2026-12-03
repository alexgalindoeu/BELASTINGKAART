// Cross-check of the bedrijfsvoorheffing engine against the official FOD Financiën simulators
// (Fisconet addenda of "Bedrijfsvoorheffing berekenen", da14799a-a9fa-420e-9b75-2004a59d4ce3):
//   SimulatorBV2026verrouilléNL.xlsx       sha256 8d10200f1bbab487a15721f5d879a8791cb5adf1bbfaef2559b47fd96b9b3b53 (January rules)
//   SimulatorBV2026novemberverrouille.xlsx sha256 e7a836381170e4dcf9907541c760156cf828feead6cd866d48774b3aea4a6ce8 (November rules)
// The formulas below are copied cell by cell from the sheet "Bezoldigingen werknemers" (rows 22 and 34-35)
// and the reduction tables from "Bijlagen 1,3,4,5 sleutelformule"; read on 2026-12-03. Excel ROUND is
// half away from zero, which equals half-up for these positive amounts. The simulators start from the
// monthly wage AFTER social deductions and apply no work-bonus or other extra reductions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const context = { window: {} };
vm.runInNewContext(await readFile(new URL('../web/js/tax-engine.js', import.meta.url), 'utf8'), context);
const bv = context.window.BKTaxEngine.withholding;
const data = JSON.parse(await readFile(new URL('../web/data/parameters.json', import.meta.url), 'utf8'));
const periods = data.payroll.professional_withholding.periods;

const ROUND = x => Math.sign(x) * Math.round(Math.abs(x) * 100 + 1e-9) / 100;
// =IF(G<=16710,G*26.75%,IF(G<=29500,4469.93+((G-16710)*42.8%),IF(G<=51050,9944.05+((G-29500)*48.15%),20320.38+((G-51050)*53.5%))))
const scale = G => G <= 16710 ? G * 0.2675 : G <= 29500 ? 4469.93 + (G - 16710) * 0.428
  : G <= 51050 ? 9944.05 + (G - 29500) * 0.4815 : 20320.38 + (G - 51050) * 0.535;
const SIM = {
  '2026_01': { tfs: 2987.98, twoTfs: 5975.96, cap: () => 13790,
    children: [0, 624, 1656, 4404, 7620, 11100, 14592, 18120, 21996], above8: 3864, other: 624 },
  '2026_11': { tfs: 3089.63, twoTfs: 6179.26, cap: both66 => both66 ? 12790 : 11780,
    children: [0, 684, 1644, 4344, 7488, 10884, 14292, 17712, 21492], above8: 3780, other: 636 }
};
const childRed = (s, n) => n <= 8 ? s.children[n] : s.children[8] + s.above8 * (n - 8);

// Row 22 (single or spouse with income) and rows 34-35 (spouse without income: huwelijksquotiënt).
function simulator(key, monthly, { quotient = false, both66 = false, children = 0, others = 0 } = {}) {
  const s = SIM[key];
  const E = ROUND(monthly * 12), F = Math.min(ROUND(E * 0.30), 6070), G = E - F;
  const K = childRed(s, children), L = s.other * others;
  let basic;
  if (!quotient) basic = ROUND(scale(G) - s.tfs);                       // H22
  else {
    const H35 = ROUND(Math.min(G * 0.30, s.cap(both66)));                // H35 / H36
    const I34 = ROUND(scale(G - H35)), I35 = ROUND(scale(H35));            // I34, I35
    basic = Math.max(0, I34 + I35 - s.twoTfs);                             // J34
  }
  return ROUND(Math.max(basic - K - L, 0) / 12);                           // M, N
}

test('the official reduction tables equal the parameters (January and November)', () => {
  for (const key of ['2026_01', '2026_11']) {
    const v = periods[key].value;
    assert.deepEqual(Object.values(v.children_reduction.by_count), SIM[key].children.slice(1), key);
    assert.equal(v.children_reduction.per_child_above_eight, SIM[key].above8);
    assert.equal(v.other_family_reductions.all.other_dependant_per_person, SIM[key].other);
    assert.equal(v.tax_on_tax_free_sum, SIM[key].tfs);
    assert.equal(v.marital_quotient.tax_on_two_tax_free_sums, SIM[key].twoTfs);
  }
});

test('the engine gives the same monthly withholding as the official simulators, cent for cent', () => {
  let n = 0;
  for (const key of ['2026_01', '2026_11']) {
    for (let cents = 50000; cents <= 1500000; cents += 1373) {
      const m = cents / 100;
      for (const fam of [{}, { children: 1 }, { children: 3 }, { children: 9 }, { others: 2 },
        { quotient: true }, { quotient: true, children: 2 }, { quotient: true, both66: true }]) {
        const input = { gross_monthly: m, social_contributions: 0,
          spouse_situation: fam.quotient ? 'spouse_no_income' : 'single', children: fam.children ?? 0,
          other_dependents: fam.others ?? 0, both_spouses_66: fam.both66 === true };
        if (fam.both66 && key === '2026_01') continue; // January has a single cap
        const got = bv.compute(input, periods[key].value).withholding;
        const want = simulator(key, m, fam);
        assert.ok(Math.abs(got - want) < 1e-9, `${key} ${m} ${JSON.stringify(fam)}: engine ${got}, simulator ${want}`);
        n++;
      }
    }
  }
  assert.ok(n > 15000);
});

test('the simulators\' own default examples', () => {
  assert.equal(simulator('2026_01', 2500, { children: 1 }), 329.01);  // N22, January file
  assert.equal(simulator('2026_01', 2500, { quotient: true, children: 1 }), 0);   // N34
  assert.equal(simulator('2026_11', 2500, { children: 5 }), 0);                  // N22, November file
});
