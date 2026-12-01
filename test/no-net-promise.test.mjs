// Audit P0-2: while the engine is blocked, no page may promise a net salary it does not show.
// When the calculation is unblocked, review these texts and remove this test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = fileURLToPath(new URL('../web', import.meta.url));
const data = JSON.parse(await readFile(path.join(WEB, 'data/parameters.json'), 'utf8'));
const PROMISES = [/bereken (je|uw|mijn) nettoloon/i, /bruto[ -]netto berekenen/i, /zo berekenen we je nettoloon/i,
  /worden afzonderlijk berekend/i, /berekend met dezelfde regels/i, /de cijfers kunt vertrouwen/i,
  /calcule[zr] (votre|mon) salaire net/i, /calcul (du )?salaire brut/i, /sont calculés et expliqués/i,
  /calculées avec les mêmes règles/i, /se fier aux chiffres/i];

async function pages(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await pages(p)); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

test('no page promises a net salary while the calculation is blocked', async () => {
  assert.equal(data.calculation_status, 'blocked_until_all_required_parameters_confirmed', 'unblocked: review the texts and this test');
  for (const file of await pages(WEB)) {
    const html = await readFile(file, 'utf8'); // head metadata included
    for (const re of PROMISES) assert.doesNotMatch(html, re, path.relative(WEB, file));
  }
});

test('the home pages say that the simulator is not ready, in the title, the description and the form', async () => {
  for (const [lang, word] of [['nl', /in opbouw/], ['fr', /en préparation/]]) {
    const html = await readFile(path.join(WEB, lang, 'index.html'), 'utf8');
    for (const re of [/<title>([^<]*)</, /name="description" content="([^"]*)"/, /property="og:title" content="([^"]*)"/,
      /property="og:description" content="([^"]*)"/, /id="simulator-title">([^<]*)</])
      assert.match(html.match(re)[1], word, lang + ' ' + re);
  }
});
