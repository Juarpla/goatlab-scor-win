import assert from 'node:assert/strict';
import { EDITORIAL_MIN_WORDS, EDITORIAL_PAGE_SIZE, EDITORIAL_ROOT, EDITORIAL_TOPICS, editorialProseWords, pagePath, topicPath } from '../src/lib/editorial.js';

const origin = process.env.GOATLAB_CHECK_ORIGIN ?? 'http://127.0.0.1:4333';
const adSlots = /<(?:aside|ins)\b[^>]*(?:\beditorial-ad-preview\b|\bdata-ad-slot=)/g;
const read = async (path, expected = 200) => {
  const response = await fetch(new URL(path, origin), { redirect: 'manual', signal: AbortSignal.timeout(20_000) });
  assert.equal(response.status, expected, path);
  return response.text();
};

const sitemap = await read('/sitemap-editorial.xml');
const links = [...sitemap.matchAll(/<loc>https:\/\/goatlab\.win([^<]+)<\/loc>/g)].map(match => match[1]);
const pages = links.filter(path => path === EDITORIAL_ROOT || path.startsWith(`${EDITORIAL_ROOT}pagina/`));
const topics = links.filter(path => path.startsWith(`${EDITORIAL_ROOT}tema/`));
const articles = links.filter(path => !pages.includes(path) && !topics.includes(path));
assert.ok(articles.length > 0);
assert.equal(new Set(articles).size, articles.length);
assert.equal(pages.length, Math.ceil(articles.length / EDITORIAL_PAGE_SIZE));
assert.deepEqual(pages, pages.map((_, index) => pagePath(index + 1)));
const listings = [];
for (const path of pages) {
  const html = await read(path);
  assert.match(html, /Posts<em>\./);
  assert.match(html, />Todos los posts<\/a>/);
  assert.equal((html.match(adSlots) ?? []).length, 1, path);
  assert.match(html, /¿Qué se juega hoy\?/);
  assert.ok((html.match(/class="editorial-card"/g) ?? []).length <= EDITORIAL_PAGE_SIZE, path);
  for (const page of pages) assert.ok(html.includes(`href="${page}"`), page);
  for (const topic of EDITORIAL_TOPICS) assert.ok(html.includes(`href="${topicPath(topic)}"`), path);
  listings.push(html);
}
for (const path of articles) {
  assert.equal(listings.filter(html => html.includes(`href="${path}"`)).length, 1, path);
  const html = await read(path);
  assert.match(html, /<dialog[^>]+id="editorial-sources"/, path);
  assert.match(html, /editorial-(diagram|figure)/, path);
  assert.match(html, /<table\b/, path);
  assert.match(html, /<span id="editorial-term-note"[^>]+>[\s\S]*?<svg class="editorial-term-art"[^>]*>[\s\S]*?<\/svg>/, path);
  assert.match(html, /class="editorial-silhouette"[^>]*\.webp"/, path);
  const prose = html.match(/<div class="editorial-prose">([\s\S]*?)<div class="editorial-sources"/)?.[1] ?? '';
  assert.ok(editorialProseWords(prose) >= EDITORIAL_MIN_WORDS, path);
  const terms = [...prose.matchAll(/<button class="editorial-term"[^>]+data-editorial-note="([^"]+)"[^>]*><strong>/g)];
  assert.ok(terms.length >= 4, path);
  assert.equal(terms.length, [...prose.matchAll(/<strong\b/g)].length, path);
  assert.equal(new Set(terms.map(term => term[0].match(/id="([^"]+)"/)?.[1])).size, terms.length, path);
  assert.match(html, /<strong>/, path);
  assert.equal((html.match(/class="editorial-card"/g) ?? []).length, 3, path);
  assert.equal((html.match(adSlots) ?? []).length, 2, path);
  assert.doesNotMatch(html, /content="noindex/);
}
const grouped = new Set();
for (const path of topics) {
  const html = await read(path);
  const listed = articles.filter(article => html.includes(`href="${article}"`));
  assert.ok(listed.length > 0 && listed.length <= EDITORIAL_PAGE_SIZE, path);
  for (const article of listed) {
    assert.ok(!grouped.has(article), article);
    grouped.add(article);
  }
}
assert.deepEqual(grouped, new Set(articles));
await read(pagePath(1).replace(/\/$/, '/pagina/1/'), 301);
for (const path of [pagePath(pages.length + 1), `${EDITORIAL_ROOT}articulo-que-no-existe/`]) {
  const html = await read(path, 404);
  assert.equal((html.match(adSlots) ?? []).length, 0, path);
  assert.doesNotMatch(html, /<script\b[^>]*src="[^"]*adsbygoogle/);
}
console.log(`Verified ${articles.length} editorials in ${pages.length} paginated listings.`);
