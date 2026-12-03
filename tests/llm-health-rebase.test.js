import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const health = 'public/data/llm-health.json';
const other = 'public/data/top.json';
const at = index => new Date(Date.UTC(2026, 11, 3, 0, 0, index)).toISOString();
const history = Array.from({ length: 200 }, (_, i) => ({ at: at(i), matchId: `history-${i}` }));
const script = { at: at(200), matchId: 'shared-id', task: 'scripts' };
const analysis = { at: at(200), matchId: 'shared-id', callId: 'analysis-call' };

function competingUpdates(t, { otherConflict = false, invalidHealth = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'goatlab-health-rebase-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  function checked(...args) {
    const result = git(...args);
    assert.equal(result.status, 0, result.stderr || result.error?.message);
    return result.stdout.trim();
  }
  const write = (path, value) => writeFileSync(join(root, path), JSON.stringify(value, null, 2) + '\n');
  checked('init', '-q', '-b', 'main');
  checked('config', 'user.name', 'GoatLab');
  checked('config', 'user.email', 'goatlab@example.test');
  const workflow = readFileSync(new URL('../.github/workflows/1-update-data.yml', import.meta.url), 'utf8');
  const driver = workflow.match(/git config --local merge\.llm-health\.driver '([^']+)'/)?.[1];
  if (driver) checked('config', 'merge.llm-health.driver', driver);
  for (const file of ['.gitattributes', 'scripts/merge-llm-health.mjs']) {
    const source = new URL(`../${file}`, import.meta.url);
    if (existsSync(source)) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      copyFileSync(source, join(root, file));
    }
  }
  mkdirSync(join(root, 'public/data'), { recursive: true });
  write(health, { updatedAt: at(199), runs: history });
  write(other, { marker: 'base' });
  checked('add', '.');
  checked('commit', '-qm', 'Base');
  checked('branch', 'update');
  write(health, { updatedAt: at(202), runs: [...history.slice(1), script] });
  if (otherConflict) write(other, { marker: 'main' });
  checked('commit', '-qam', 'Update scripts');
  checked('checkout', '-q', 'update');
  write(health, { updatedAt: at(201), runs: invalidHealth ? null : [...history.slice(1), analysis] });
  if (otherConflict) write(other, { marker: 'update' });
  checked('commit', '-qam', 'Update analysis');
  return { root, git, checked };
}

test('rebasing a data update preserves both telemetry batches and the newest 200 distinct runs', t => {
  const { root, checked } = competingUpdates(t);
  checked('rebase', '--autostash', 'main');
  assert.deepEqual(JSON.parse(readFileSync(join(root, health), 'utf8')), {
    updatedAt: at(202),
    runs: [...history.slice(2), script, analysis],
  });
});

test('an unrelated data conflict still requires review', t => {
  const { git, checked } = competingUpdates(t, { otherConflict: true });
  assert.notEqual(git('rebase', '--autostash', 'main').status, 0);
  assert.equal(checked('diff', '--name-only', '--diff-filter=U'), other);
});

test('an invalid telemetry file still requires review', t => {
  const { git, checked } = competingUpdates(t, { invalidHealth: true });
  assert.notEqual(git('rebase', '--autostash', 'main').status, 0);
  assert.equal(checked('diff', '--name-only', '--diff-filter=U'), health);
});
