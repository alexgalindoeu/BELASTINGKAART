// Launched on 2026-12-18 (owner's decision): every page in the sitemap is open to search engines;
// only the style guide, the 404 page and the embeddable widgets stay out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { discoverPages, WEB, SITE } from '../tools/lib/pages.mjs';
import { LAUNCH_HOLD } from '../tools/lib/head.mjs';

test('the launch hold is off and every page of the sitemap can be indexed', async () => {
  assert.equal(LAUNCH_HOLD, false);
  const sitemap = await readFile(path.join(WEB, 'sitemap.xml'), 'utf8');
  for (const p of await discoverPages()) {
    assert.doesNotMatch(p.html, /data-launch-hold/, p.route);
    assert.equal(sitemap.includes(`<loc>${SITE}/${p.route}</loc>`), !/<meta name="robots" content="noindex/.test(p.html), p.route);
  }
  assert.doesNotMatch(await readFile(path.join(WEB, 'index.html'), 'utf8'), /noindex/);
  for (const f of ['404.html', 'widget/nl.html', 'widget/fr.html']) assert.match(await readFile(path.join(WEB, f), 'utf8'), /content="noindex/, f);
  const robots = await readFile(path.join(WEB, 'robots.txt'), 'utf8');
  assert.match(robots, /Sitemap: https:\/\/belastingkaart\.be\/sitemap\.xml/);
  assert.doesNotMatch(robots, /Disallow: \/\s*$/m);
});
