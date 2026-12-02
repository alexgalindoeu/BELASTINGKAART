// Owner's decision (2026-12-02): no indexing until the site is solid (tools/lib/head.mjs LAUNCH_HOLD).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { discoverPages, WEB } from '../tools/lib/pages.mjs';
import { LAUNCH_HOLD, LAUNCH_HOLD_META } from '../tools/lib/head.mjs';

test('while the launch hold is on, every page tells search engines not to index it', async () => {
  assert.equal(LAUNCH_HOLD, true, 'launch: remove this test or update it');
  const pages = await discoverPages();
  assert.ok(pages.length > 140);
  for (const p of pages) assert.match(p.html, /<meta name="robots" content="noindex"/, p.route);
  for (const f of ['index.html', '404.html', 'widget/nl.html', 'widget/fr.html'])
    assert.match(await readFile(path.join(WEB, f), 'utf8'), /<meta name="robots" content="noindex/, f);
  // the hold does not change which pages count as indexable for the sitemap and hreflang checks
  assert.ok(pages.filter(p => !p.noindex).length > 140);
  const robots = await readFile(path.join(WEB, 'robots.txt'), 'utf8');
  assert.doesNotMatch(robots, /Disallow: \/\s*$/m, 'crawlers must be able to read the noindex tag');
  assert.ok(LAUNCH_HOLD_META.includes('data-launch-hold'));
});
