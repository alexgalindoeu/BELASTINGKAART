// Pages per municipality and per province (tools/build_gemeentepaginas.mjs): every rate shown
// comes from web/data/gemeentebelasting.json, every municipality of web/data/gemeenten.json has
// its NL and FR page, and the module pages (roadmap) stay without rates.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, pct, slugify } from '../tools/build_gemeentepaginas.mjs';

const WEB = fileURLToPath(new URL('../web/', import.meta.url));
const gemeenten = JSON.parse(await readFile(path.join(WEB, 'data/gemeenten.json'), 'utf8'));
const data = JSON.parse(await readFile(path.join(WEB, 'data/gemeentebelasting.json'), 'utf8'));
const rates = data.municipal_surcharge.municipalities;
const LANGS = ['nl', 'fr'];
const dirs = {};
for (const lang of LANGS) dirs[lang] = (await readdir(path.join(WEB, lang, BASE[lang]), { withFileTypes: true })).filter(e => e.isDirectory()).map(e => e.name);
const read = (lang, slug) => readFile(path.join(WEB, lang, BASE[lang], slug, 'index.html'), 'utf8');
const decode = s => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'");
// Collapses spaces and line breaks but keeps the no-break space of "7,0 %".
const text = html => decode(html.replace(/<[^>]+>/g, ' ')).replace(/[ \t\r\n]+/g, ' ');

test('one page per municipality and per province or region, in both languages', () => {
  const groups = gemeenten.provinces.length + 1; // the Brussels-Capital Region has no province
  for (const lang of LANGS) assert.equal(dirs[lang].length, gemeenten.municipalities.length + groups, lang);
  assert.equal(gemeenten.municipalities.length, 565);
});

test('the slug follows the name in the page language; a shared French name keeps it for the official one', () => {
  for (const m of gemeenten.municipalities) {
    assert.ok(dirs.nl.includes(slugify(m.name_nl)), m.name_nl);
    if (m.nis !== '46021') assert.ok(dirs.fr.includes(slugify(m.name_fr)), m.name_fr);
  }
  // Sint-Niklaas is "Saint-Nicolas" in French, as the Walloon municipality Saint-Nicolas.
  assert.ok(dirs.fr.includes('saint-nicolas') && dirs.fr.includes('sint-niklaas'));
});

test('every municipality page states its official rate, year and source', async () => {
  for (const m of gemeenten.municipalities) for (const lang of LANGS) {
    const slug = lang === 'fr' && m.nis === '46021' ? 'sint-niklaas' : slugify(lang === 'nl' ? m.name_nl : m.name_fr);
    const html = await read(lang, slug);
    const rate = pct(rates[m.nis].rate, lang);
    assert.ok(decode(html.match(/<title>([^<]*)/)[1]).includes(rate), `${lang} ${slug}: rate in the title`);
    const facts = text(html.match(/<tbody>[\s\S]*?<\/tbody>/)[0]);
    assert.ok(facts.startsWith(` ${lang === 'nl' ? 'Aanvullende gemeentebelasting' : 'Taxe communale additionnelle'} ${rate.replace('00a0', ' ')} `), `${lang} ${slug}: ${facts.slice(0, 80)}`);
    assert.match(text(html), lang === 'nl' ? /aanslagjaar 2026/ : /exercice d’imposition 2026/);
    assert.ok(html.includes(data.source_url) || html.includes('fin.belgium.be/fr/particuliers/declaration-impot/avertissement-extrait-de-role/taxe-communale'), slug);
    assert.match(html, /<meta name="robots" content="noindex" data-launch-hold>/, 'launch hold');
  }
});

test('every rate in every table matches the official data', async () => {
  const bySlug = { nl: new Map(), fr: new Map() };
  for (const m of gemeenten.municipalities) {
    bySlug.nl.set(slugify(m.name_nl), m.nis);
    bySlug.fr.set(m.nis === '46021' ? 'sint-niklaas' : slugify(m.name_fr), m.nis);
  }
  let rows = 0;
  for (const lang of LANGS) for (const dir of dirs[lang]) {
    const html = await read(lang, dir);
    for (const [, slug, cells] of html.matchAll(/<tr><th scope="row"><a href="\.\.\/([^/]+)\/">[^<]*<\/a><\/th>((?:<td[^>]*>[^<]*<\/td>)+)<\/tr>/g)) {
      const nis = bySlug[lang].get(slug);
      if (!nis) continue; // a link to a province page in the facts table
      const last = [...cells.matchAll(/<td[^>]*>([^<]*)<\/td>/g)].at(-1)[1];
      assert.equal(last, pct(rates[nis].rate, lang), `${lang}/${dir}: ${slug}`);
      rows++;
    }
  }
  assert.ok(rows > 10000, rows + ' rows checked');
});

test('province pages list exactly their municipalities; averages are recomputed from the data', async () => {
  const mean = list => list.reduce((s, m) => s + rates[m.nis].rate, 0) / list.length;
  const flanders = gemeenten.municipalities.filter(m => m.region === 'flanders');
  for (const p of gemeenten.provinces) {
    const members = gemeenten.municipalities.filter(m => m.province_nis === p.nis);
    const html = await read('nl', slugify(p.name_nl));
    const listed = [...html.matchAll(/<tr><th scope="row"><a href="\.\.\/([^/]+)\/">/g)].map(x => x[1]);
    assert.deepEqual(listed.sort(), members.map(m => slugify(m.name_nl)).sort(), p.name_nl);
    const avg = (100 * mean(members)).toLocaleString('nl-BE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    assert.ok(text(html).includes(`Gemiddeld tarief (ongewogen) ${avg} %`), p.name_nl + ' ' + avg);
  }
  const gent = await read('nl', 'gent');
  const avgFl = (100 * mean(flanders)).toLocaleString('nl-BE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  assert.ok(text(gent).includes(`Vlaams Gewest ${flanders.length} ${avgFl} %`), 'Flemish average on the Gent page');
});

test('merged municipalities name the former ones (Statbel)', async () => {
  for (const merger of gemeenten.mergers) {
    const m = gemeenten.municipalities.find(x => x.nis === merger.new.nis);
    const t = text(await read('nl', slugify(m.name_nl)));
    for (const old of merger.merged) assert.ok(t.includes(old.name), `${m.name_nl}: ${old.name}`);
  }
});

test('the module pages link every province page and show no rate (roadmap pages)', async () => {
  for (const [lang, file] of [['nl', 'nl/gemeentebelasting/index.html'], ['fr', 'fr/taxe-communale/index.html']]) {
    const html = await readFile(path.join(WEB, file), 'utf8');
    assert.doesNotMatch(text(html), /\d[\d.,]*\s?%/, file);
    for (const p of gemeenten.provinces) assert.ok(html.includes(`href="${slugify(lang === 'nl' ? p.name_nl : p.name_fr)}/"`), `${file}: ${p.name_nl}`);
  }
});
