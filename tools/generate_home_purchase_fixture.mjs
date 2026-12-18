// Independent generator for test/fixtures/home_purchase_cases.json: rates transcribed by hand from
// docs/sources/woning_kopen_2026-12-18.md (not read from params/), integer arithmetic in 1/1000 EUR.
//   node tools/generate_home_purchase_fixture.mjs
import { writeFileSync } from 'node:fs';
const prices = [1, 7, 99999, 150000, 199999, 200000, 200001, 238095, 238096, 250000, 263157, 263158, 300000, 333333,
  350000, 425001, 499999, 500000, 599999, 600000, 600001, 750000, 1234567, 100000000];
const expect = (p, region, own) => {
  const n = BigInt(p);
  if (region === 'flanders') return n * (own ? 20n : 120n);
  if (region === 'wallonia') return n * (own ? 30n : 125n);
  if (!own || p > 600000) return n * 125n;
  return p <= 200000 ? 0n : (n - 200000n) * 125n;
};
const cases = [];
for (const price of prices) for (const region of ['flanders', 'brussels', 'wallonia']) for (const only_own_home of [true, false])
  cases.push({ price, region, only_own_home, duty: Number(expect(price, region, only_own_home)) / 1000 });
writeFileSync(new URL('../test/fixtures/home_purchase_cases.json', import.meta.url),
  JSON.stringify({ generator: 'tools/generate_home_purchase_fixture.mjs', cases }, null, 1) + '\n');
console.log(cases.length, 'cases');
