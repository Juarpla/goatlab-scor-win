import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const publisher = fileURLToPath(new URL('../actions/5-editorial/publish.mjs', import.meta.url));
const schema = ['0002_editorial.sql', '0003_editorial_capacity.sql']
  .map(name => readFileSync(new URL(`../migrations/${name}`, import.meta.url), 'utf8')).join('\n');

function mockServices(schema) {
  const db = new DatabaseSync(':memory:');
  db.exec(schema);
  const original = { title: 'Los futbolistas mejor pagados del mundo', leadHtml: '<p>Edición original</p>',
    sources: [{ name: 'Forbes', url: 'https://www.forbes.com/ranking' }] };
  const date = '2026-11-14';
  const insert = db.prepare('INSERT INTO editorials VALUES (?, ?, ?, ?, ?, NULL, ?)');
  insert.run('futbolistas-mejor-pagados', 1, date, date, date, JSON.stringify(original));
  for (let n = 2; n <= 24; n++) insert.run(`guide-${n}`, n, date, date, date, JSON.stringify({ title: `Guide ${n}` }));

  globalThis.fetch = async (url, options) => {
    const site = new URL(url);
    if (site.hostname === 'api.cloudflare.com') {
      const request = JSON.parse(options.body);
      const result = (request.batch ?? [request]).map(({ sql, params = [] }) => {
        const statement = db.prepare(sql);
        return sql.startsWith('SELECT') ? { success: true, results: statement.all(...params) }
          : { success: true, meta: statement.run(...params) };
      });
      return Response.json({ success: true, result });
    }
    if (site.hostname === 'mock-model.test') {
      const { messages } = JSON.parse(options.body);
      const sectionCount = messages[0].content.includes('Use four or five sections') ? 4 : 1;
      const paragraph = 'La **compensación garantizada** suma pagos anuales y permite explicar la diferencia entre el registro del club y el presupuesto de la liga. '.repeat(5).trim();
      const draft = {
        nextQuestion: '¿Qué cambia cuando se revisan las condiciones del siguiente contrato?',
        sections: Array.from({ length: sectionCount }, () => ({ heading: 'Una comparación útil', paragraphs: [paragraph, paragraph] })),
        evidence: Array.from({ length: 4 }, (_, i) => ({ source: (i % 2) + 1, passage: 1, claim: 'La fuente distingue dos conceptos distintos.' })),
        lead: [paragraph, paragraph], description: 'Una explicación de la evidencia y sus límites para leer los números del fútbol.',
        glossary: { term: 'compensación garantizada', definition: 'Pago comprometido por contrato y expresado como importe anual.' },
        table: { caption: 'Comparación de dos conceptos en dólares', headers: ['Concepto', 'Importe'], rows: [['Salario', '10'], ['Cargo', '5']] },
      };
      return Response.json({ choices: [{ message: { content: JSON.stringify(draft) }, finish_reason: 'stop' }] });
    }
    const html = '<main>Una fuente describe la diferencia entre salario base, compensación garantizada y cargo presupuestario. Lionel Messi aparece en la guía de remuneraciones de la liga con datos del período indicado.</main>';
    const response = new Response(html, { status: site.hostname.endsWith('forbes.com') ? 403 : 200 });
    Object.defineProperty(response, 'url', { value: url });
    return response;
  };
  process.on('exit', () => {
    const rows = db.prepare('SELECT slug, payload FROM editorials ORDER BY position').all();
    writeFileSync('published.json', JSON.stringify(rows));
  });
}

function runPublisher(t, ...args) {
  const cwd = mkdtempSync(path.join(tmpdir(), 'goatlab-editorial-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const mock = `import { DatabaseSync } from 'node:sqlite'; import { writeFileSync } from 'node:fs'; (${mockServices})(${JSON.stringify(schema)});`;
  const result = spawnSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(mock)}`, publisher, ...args], {
    cwd, encoding: 'utf8', timeout: 10_000,
    env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: 'test', GOATLAB_D1_API_TOKEN: 'test', MISTRAL_API_KEY: 'test',
      EDITORIAL_PROVIDER_ORDER: 'MISTRAL_MODEL', MISTRAL_BASE_URL: 'https://mock-model.test/v1' },
  });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  const reportDir = path.join(cwd, 'editorial-brief');
  const [report] = readdirSync(reportDir);
  return { brief: JSON.parse(readFileSync(path.join(reportDir, report), 'utf8')),
    published: JSON.parse(readFileSync(path.join(cwd, 'published.json'), 'utf8')) };
}

test('refreshing the salary guide uses independent public sources when Forbes returns 403', t => {
  const { brief, published } = runPublisher(t, '--refresh');
  assert.equal(brief.status, 'published');
  assert.equal(brief.publishedSlug, 'futbolistas-mejor-pagados');
  assert.ok(brief.sourceUrls.some(url => new URL(url).hostname === 'www.mlsplayers.org'));
  assert.ok(brief.sourceUrls.some(url => new URL(url).hostname === 'www.mlssoccer.com'));
  const article = JSON.parse(published[0].payload);
  assert.equal(article.leadHtml, '<p>Edición original</p>');
  assert.match(article.updateHtml, /compensación garantizada/);
  assert.ok(article.sources.some(source => source.name === 'Forbes'));
});

test('publishing a new guide grows an existing 24-guide catalog and preserves each URL', t => {
  const { brief, published } = runPublisher(t);
  assert.equal(brief.mode, 'create');
  assert.equal(brief.status, 'published');
  assert.equal(published.length, 25);
  assert.equal(published[0].slug, 'futbolistas-mejor-pagados');
  assert.equal(published.at(-2).slug, 'guide-24');
  assert.equal(published.at(-1).slug, brief.publishedSlug);
});

test('a targeted preview requests a short update and leaves the published guide intact', t => {
  const { brief, published } = runPublisher(t, '--refresh', '--preview', '--article=futbolistas-mejor-pagados');
  assert.equal(brief.status, 'preview');
  assert.equal(brief.publishedSlug, 'futbolistas-mejor-pagados');
  assert.equal(brief.draft.sections.length, 1);
  assert.equal(JSON.parse(published[0].payload).updateHtml, undefined);
  assert.equal(published.length, 24);
});
