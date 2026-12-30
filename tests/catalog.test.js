import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { sync } from '../scripts/catalog.js';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'catalog-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (path, value) => {
    const file = join(root, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n');
  };
  const read = path => JSON.parse(readFileSync(join(root, path), 'utf8'));
  const addPlugin = (name, skill) => {
    put(`plugins/${name}/plugin.json`, {
      $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
      name,
      version: '0.1.0',
      description: 'Test plugin',
      author: { name: 'Author' },
    });
    put(`plugins/${name}/skills/${skill}/SKILL.md`, `---\nname: ${skill}\ndescription: Test skill\n---\nBody`);
  };
  put('VERSION', '0.1.0\n');
  addPlugin('tools', 'review');
  sync(root, { write: true });
  return { root, put, read, addPlugin };
}

const manifest = 'plugins/tools/plugin.json';
const claudeManifest = 'plugins/tools/.claude-plugin/plugin.json';
const skill = 'plugins/tools/skills/review/SKILL.md';

test('each client indexes plugins in the same order and detects stale files', t => {
  const { root, put, read, addPlugin } = fixture(t);
  addPlugin('docs', 'summarize');
  sync(root, { write: true });
  const paths = ['./plugins/docs', './plugins/tools'];
  const claude = '.claude-plugin/marketplace.json';
  const codex = '.agents/plugins/marketplace.json';
  assert.deepEqual(read(claude).plugins.map(p => p.source), paths);
  assert.deepEqual(read(codex).plugins.map(p => p.source.path), paths);
  assert.deepEqual(read('skills.sh.json').paths, paths.map(path => `${path}/skills`));
  for (const path of [claude, codex, 'skills.sh.json', claudeManifest]) {
    put(path, {});
    assert.throws(() => sync(root), /Stale/);
    sync(root, { write: true });
    sync(root);
  }
});

test('synchronizes both plugin manifests with a stable release version', t => {
  const { root, put, read } = fixture(t);
  put('VERSION', '3.4.5');
  assert.throws(() => sync(root), /Stale/);
  sync(root, { write: true });
  for (const file of [manifest, claudeManifest]) assert.equal(read(file).version, '3.4.5');
  sync(root);
  for (const version of ['v1.2.3', '1.2.3-beta', '01.0.0', '1.0']) {
    put('VERSION', version);
    assert.throws(() => sync(root, { write: true }), /VERSION/);
  }
});

test('rejects invalid plugin metadata instead of publishing it', t => {
  const { root, put, read } = fixture(t);
  const plugin = read(manifest);
  for (const change of [{ name: 'other' }, { $schema: 'other' }, { author: {} }, { description: ' ' }]) {
    put(manifest, { ...plugin, ...change });
    assert.throws(() => sync(root, { write: true }), /plugin\.json/);
  }
});

test('validates YAML, required fields, name, description and body', t => {
  const { root, put } = fixture(t);
  for (const header of [
    'name: wrong\ndescription: Test',
    'name: review\nname: review\ndescription: Test',
    'name: review\ndescription: [',
    'name: review\ndescription: 123',
    'name: review\ndescription: "  "',
    'name: review',
    'description: Test',
    'name: review\ndescription: ' + 'x'.repeat(1025),
  ]) {
    put(skill, `---\n${header}\n---\nBody`);
    assert.throws(() => sync(root), /SKILL\.md/);
  }
  put(skill, '---\nname: review\ndescription: Review\n---\n  ');
  assert.throws(() => sync(root), /instructions/);
});

test('allows skill edits before a release and preserves portable metadata', t => {
  const { root, put, read } = fixture(t);
  const plugin = { ...read(manifest), extensions: { 'com.openai': {} } };
  put(manifest, plugin);
  put(skill, '---\nname: review\ndescription: >\n  Review changes\nmetadata:\n  author: Example\n---\nUpdated');
  sync(root);
  sync(root, { write: true });
  assert.deepEqual(read(manifest), plugin);
});

test('rejects duplicate and misplaced skills', t => {
  const { root, put, addPlugin } = fixture(t);
  put('plugins/tools/nested/SKILL.md', 'Unexpected');
  assert.throws(() => sync(root), /nested/);
  addPlugin('extra', 'review');
  assert.throws(() => sync(root), /Duplicate skill/);
});

test('refuses symlinks in both skill bundles and generated indexes', t => {
  const { root } = fixture(t);
  for (const path of ['plugins/tools/linked', 'skills.sh.json']) {
    const link = join(root, path);
    rmSync(link, { force: true });
    symlinkSync(join(root, 'VERSION'), link);
    assert.throws(() => sync(root, { write: true }), /Symlink/);
    rmSync(link);
  }
});
