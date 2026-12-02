import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { runInNewContext } from 'node:vm';
import { EDITORIAL_LIMIT, EDITORIAL_MIN_WORDS, EDITORIAL_ROOT as editorialRoot, annotateEditorialProse, editorialProseWords } from '../src/lib/editorial.js';
import { isAdvertisingPage, isIndexablePage, isProductionPage, robotsDirective } from '../src/lib/page-policy.js';

const root = 'dist/client';
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);
const files = walk(root);
const site = new URL('https://goatlab.win');
const assetPaths = new Set(files.map(file => `/${relative(root, file)}`));
const htmlPages = new Map();
const dynamicPage = path => path === '/' || path === '/encuentros/' || path.startsWith(editorialRoot) || /^\/partido\/[a-z0-9][a-z0-9_-]+\/?$/i.test(path);
const attribute = (tag, name) => {
  const value = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return value && (value[1] ?? value[2] ?? value[3]);
};

for (const file of files.filter(file => file.endsWith('.html'))) {
  const path = `/${relative(root, file)}`;
  const html = readFileSync(file, 'utf8');
  const markup = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const tags = [...markup.matchAll(/<[a-z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*?>/gi)].map(([tag]) => tag);
  htmlPages.set(path, {
    ids: new Set(tags.map(tag => attribute(tag, 'id')).filter(Boolean)),
    hrefs: new Set(tags.filter(tag => /^<a(?:\s|>)/i.test(tag)).map(tag => attribute(tag, 'href')).filter(href => href !== null)),
    canonicals: tags.filter(tag => /^<link\b/i.test(tag) && attribute(tag, 'rel') === 'canonical').map(tag => attribute(tag, 'href')),
    descriptions: tags.filter(tag => /^<meta\b/i.test(tag) && attribute(tag, 'name') === 'description').map(tag => attribute(tag, 'content')),
    robots: tags.filter(tag => /^<meta\b/i.test(tag) && attribute(tag, 'name') === 'robots').map(tag => attribute(tag, 'content')),
  });
}

function targetPath(path) {
  if (assetPaths.has(path)) return path;
  return `${path.replace(/\/$/, '')}/index.html`;
}

const brokenLinks = [];
for (const [file, { hrefs }] of htmlPages) {
  const page = file.replace(/\/index\.html$/, '/');
  for (const rawHref of hrefs) {
    const href = rawHref.trim();
    if (!href || href === '#') {
      brokenLinks.push(`${page} → ${JSON.stringify(rawHref)} (empty destination)`);
      continue;
    }
    const target = new URL(href.replaceAll('&amp;', '&'), new URL(page, site));
    if (!['http:', 'https:'].includes(target.protocol) || target.hostname !== site.hostname) continue;
    const path = targetPath(decodeURIComponent(target.pathname));
    const fragment = decodeURIComponent(target.hash.slice(1).split(':~:')[0]);
    if ((!assetPaths.has(path) && !dynamicPage(target.pathname)) || (fragment && htmlPages.has(path) && !htmlPages.get(path).ids.has(fragment))) {
      brokenLinks.push(`${page} → ${href}`);
    }
  }
}
assert.ok(!brokenLinks.length, `${brokenLinks.length} broken internal links:\n${brokenLinks.join('\n')}`);

const tools = files.filter(file => file.endsWith('/index.html') && isProductionPage(`/${relative(root, file).replace(/index\.html$/, '')}`));
assert.ok(tools.length > 0, 'No se encontraron herramientas en la compilación');
for (const file of tools) {
  const html = readFileSync(file, 'utf8');
  const path = `/${relative(root, file)}`;
  assert.deepEqual(htmlPages.get(path).robots, [robotsDirective(path.replace(/index\.html$/, ''))], `${file}: incorrect robots directive`);
  assert.ok(!html.includes('pagead/js/adsbygoogle.js'), `${file}: carga AdSense`);
  assert.ok(!html.includes('fundingchoicesmessages.google.com'), `${file}: carga CMP publicitaria`);
  assert.ok(!/class="adsbygoogle\b|data-ad-slot=/.test(html), `${file}: renders an ad slot`);
}
assert.ok(!files.some(file => /\/partido\/[^/]+\/motion-prompts(?:\/index\.html|\.json)$/.test(file)), 'Retired motion tools should still be absent');
const robots = readFileSync(join(root, 'robots.txt'), 'utf8');
assert.ok(!/^\s*Disallow:\s*\/(?:partido(?:\/|\s*$)|\s*$)/im.test(robots), 'robots.txt must let crawlers read match responses');
const sitemapFiles = files.filter(file => /sitemap-\d+\.xml$/.test(file));
assert.ok(sitemapFiles.length > 0, 'Falta sitemap');
const sitemapUrls = new Set();
for (const file of sitemapFiles) {
  for (const [, url] of readFileSync(file, 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)) {
    assert.ok(isIndexablePage(url), `Non-indexable page in sitemap: ${url}`);
    sitemapUrls.add(url);
  }
}
for (const [file, page] of htmlPages) {
  if (!file.endsWith('/index.html')) continue;
  assert.equal(page.canonicals.length, 1, file);
  const canonical = new URL(page.canonicals[0]);
  assert.equal(canonical.origin, site.origin, file);
  assert.ok(canonical.pathname.endsWith('/') && !canonical.search && !canonical.hash, file);
  assert.ok(htmlPages.has(targetPath(canonical.pathname)), `${file}: canonical target is missing`);
}
assert.ok(![...sitemapUrls].some(url => /\/(?:partido|fuentes|encuentros\/archivo)\//.test(new URL(url).pathname)));
const sitemapIndex = readFileSync(join(root, 'sitemap-index.xml'), 'utf8');
for (const file of ['sitemap-matches.xml', 'sitemap-editorial.xml']) assert.ok(sitemapIndex.includes(`https://goatlab.win/${file}`));
assert.deepEqual(readFileSync(join(root, '_redirects'), 'utf8').trim().split(/\r?\n/), [
  '/fuentes /metodologia/ 301', '/fuentes/ /metodologia/ 301',
]);
const articles = JSON.parse(readFileSync(join(root, 'editorial-seed.json'), 'utf8'));
assert.equal(articles.length, EDITORIAL_LIMIT);
assert.equal(new Set(articles.map(article => article.slug)).size, EDITORIAL_LIMIT);
for (const article of articles) {
  assert.ok(article.sources.length > 1 && article.visual?.caption, article.slug);
  const prose = article.leadHtml + article.bodyHtml + article.extraHtml;
  const words = editorialProseWords(prose);
  assert.ok(words >= EDITORIAL_MIN_WORDS, `${article.slug}: ${words} prose words`);
  assert.match(prose, /<strong>/, article.slug);
  assert.match(prose, /<table\b/, article.slug);
  const annotated = annotateEditorialProse([prose], article.glossary, article.highlights)[0];
  const notes = [...annotated.matchAll(/<button class="editorial-term"[^>]+data-editorial-note="([^"]+)"[^>]*><strong>/g)];
  assert.ok(notes.length >= 4, article.slug);
  assert.equal(notes.length, [...annotated.matchAll(/<strong\b/g)].length, article.slug);
  assert.match(annotated, / data-editorial-glossary/, article.slug);
}
const methodology = readFileSync(join(root, 'metodologia/index.html'), 'utf8');
const footer = methodology.match(/<footer\b[^>]*class="site-footer[^"\n]*"[^>]*>[\s\S]*?<\/footer>/i)?.[0] ?? '';
for (const path of ['/nosotros/', '/terminos/', '/privacidad/', '/cookies/', '/contacto/', editorialRoot, '/metodologia/']) {
  assert.ok(footer.includes(`href="${path}"`), `Missing footer link: ${path}`);
  if (path !== editorialRoot) assert.ok(sitemapUrls.has(new URL(path, site).href), `Missing from sitemap: ${path}`);
}
const ads = readFileSync(join(root, 'ads.txt'), 'utf8');
assert.match(ads, /^google\.com, pub-\d{16}, DIRECT, f08c47fec0942fa0$/m, 'Invalid ads.txt declaration');
const serving = methodology.includes('pagead/js/adsbygoogle.js');
for (const file of files.filter(file => file.endsWith('/index.html') || file === join(root, 'index.html'))) {
  const path = `/${relative(root, file).replace(/index\.html$/, '')}`;
  const html = readFileSync(file, 'utf8');
  const shouldServe = serving && isAdvertisingPage(path);
  assert.equal(html.includes('pagead/js/adsbygoogle.js'), shouldServe, file);
  assert.equal(html.includes('fundingchoicesmessages.google.com'), shouldServe, file);
  assert.equal(html.includes('id="revoke-consent"'), shouldServe, file);
}
if (serving) {
  const signal = [...methodology.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(match => match[1]).find(script => script.includes('function signalGooglefcPresent'));
  assert.ok(signal, 'Missing CMP presence signal');
  const frames = [];
  runInNewContext(signal, { window: { frames: {} }, document: { body: { appendChild: frame => frames.push(frame) }, createElement: () => ({ style: {} }) } });
  assert.ok(frames.some(frame => frame.name === 'googlefcPresent'), 'CMP presence signal did not run');
}
const ignoredAssets = readFileSync(join(root, '.assetsignore'), 'utf8').split(/\r?\n/);
for (const path of ['/data/history-stats.json', '/data/predictions.json', '/data/team-stats.json', '/data/fixtures.json', '/data/finished-at.json', '/data/match-archive.json', '/data/llm-analysis.json', '/editorial-seed.json']) {
  assert.ok(ignoredAssets.includes(path), `Internal capture exposed by the deployment: ${path}`);
}
const headers = readFileSync(join(root, '_headers'), 'utf8');
for (const path of ['/data/*', '/match-probabilities/*', '/content-index.json', '/partido/*.json']) {
  assert.ok(headers.includes(`${path}\n  X-Robots-Tag: noindex`), `Falta exclusión de JSON en Cloudflare: ${path}`);
}
for (const file of files.filter(file => /\/partido\/[^/]+\/index\.html$/.test(file))) {
  const html = readFileSync(file, 'utf8');
  assert.ok(!html.includes('SabidurIA externa'), `${file}: provider copy used as the primary fallback`);
  assert.ok(!/href="\/partido\/[^"/]+\/(?:scripts|image-prompts|video-prompts|media)\/?"/.test(html), `${file}: enlaza herramientas desde el análisis público`);
}
console.log(`Publicación verificada: ${htmlPages.size} páginas sin enlaces internos rotos; ${tools.length} herramientas sin indexación ni publicidad; ${sitemapUrls.size} URL en sitemap estático; ${articles.length} artículos iniciales con fuentes.`);
