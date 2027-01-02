import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';

const skills = resolve(import.meta.dirname, '../plugins/boring-code/skills');
const temp = mkdtempSync(join(tmpdir(), 'boring-code-'));
after(() => rmSync(temp, { recursive: true, force: true }));
let count = 0;

/** A disposable repository with `before` committed and `now` on top of it, uncommitted. */
function project(before, now) {
  const cwd = join(temp, String((count += 1)));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=', ...args], { cwd, stdio: 'pipe' });
  const write = (files) => {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(cwd, path)), { recursive: true });
      writeFileSync(join(cwd, path), text);
    }
  };
  mkdirSync(cwd);
  git('init', '-q', '-b', 'main');
  if (before) {
    write(before);
    git('add', '.');
    git('commit', '-qm', 'start');
  }
  write(now);
  return { cwd, git };
}

function scan(cwd, ...args) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(skills, 'boring-construction/scripts/scan.mjs'), ...args], { cwd, encoding: 'utf8' });
  const found = stdout.trim().split('\n').slice(0, -1).map((line) => line.split(': ')[0]);
  return { status, found, stdout, stderr };
}

const bad = {
  'a.ts': [
    'try { pay(); } catch (err) {',
    '  logger.error("failed", { err });',
    '  return 0;',
    '}',
    'const user = await load().catch(() => null);',
    'switch (kind) { default: return false; }',
    'await fetch(`${base}/orders`);',
    'await fetch(url, { method: "POST" });',
    'charge(order, { idempotencyKey: randomUUID() });',
    'create(order, true, false);',
  ].join('\n'),
  'b.py': 'try:\n    pay()\nexcept Exception as err:\n    logger.error(err)\n    return None\nrequests.post(url, json=body)\n',
  'c.go': 'if err != nil {\n\tlog.Println(err)\n\treturn nil\n}\nhttp.Get(url)\n',
  'migrations/2.sql': '-- DROP TABLE old;\nALTER TABLE users RENAME COLUMN name TO full_name;\nALTER TABLE users DROP COLUMN age;\n',
};

const good = {
  'a.ts': [
    'try { pay(); } catch (err) { throw new PaymentError("failed", { cause: err }); }',
    'try { clean(); } catch { /* the file may already be gone */ }',
    'try { pay(); } catch (err) { logger.error(err); return { status: "unavailable" }; }',
    'try { return parse(text); } catch { return null; /* the caller reports it */ }',
    'switch (kind) { default: return null; // an open set\n}',
    'switch (kind) { default: throw new Error(kind); }',
    'await fetch(url, { signal: AbortSignal.timeout(5000) });',
    'await fetch(url, options);',
    'await fetch(url, { ...defaults, method: "POST" });',
    'export default { async fetch(request) { return env.ASSETS.fetch(request); } };',
    'charge(order, { idempotencyKey: `order-${order.id}` });',
    'create(order, { paid: true, sent: false });',
  ].join('\n'),
  'b.py': 'try:\n    value = cache[key]\nexcept KeyError:\n    return None\nrequests.post(url, json=body, timeout=5)\n',
  'c.go': 'if err != nil {\n\treturn nil, fmt.Errorf("load order: %w", err)\n}\n',
  'migrations/2.sql': 'ALTER TABLE users ADD COLUMN full_name text;\n',
  'migrations/2.down.sql': 'ALTER TABLE users DROP COLUMN full_name;\n',
  'tests/a.ts': 'f(true, true);',
  'src/a.test.ts': 'await fetch(url);',
  'notes.md': 'DROP TABLE users; fetch(url)',
};

test('the scan reports each mistake with its file and line', () => {
  const { status, found } = scan(project({ 'x.txt': '' }, bad).cwd);
  assert.deepEqual(found, [
    'a.ts:1 hidden-failure', 'a.ts:5 hidden-failure', 'a.ts:6 hidden-failure', 'a.ts:7 no-timeout', 'a.ts:8 no-timeout',
    'a.ts:9 new-key-per-attempt', 'a.ts:10 bare-booleans',
    'b.py:3 hidden-failure', 'b.py:6 no-timeout',
    'c.go:1 hidden-failure', 'c.go:5 no-timeout',
    'migrations/2.sql:2 one-step-migration', 'migrations/2.sql:3 one-step-migration',
  ]);
  assert.equal(status, 1);
});

test('the scan accepts the corrected versions', () => {
  const { status, stdout } = scan(project({ 'x.txt': '' }, good).cwd);
  assert.equal(stdout, 'boring-code: 0 finding(s) in 5 changed file(s)\n');
  assert.equal(status, 0);
});

test('the scan leaves old lines alone and follows --base across commits', () => {
  const old = 'create(order, true, false);\n';
  const { cwd, git } = project({ 'a.ts': old }, { 'a.ts': `${old}send(order, false, true);\n` });
  assert.deepEqual(scan(cwd).found, ['a.ts:2 bare-booleans']);
  git('switch', '-qc', 'feature');
  git('commit', '-qam', 'more');
  assert.deepEqual(scan(cwd).found, []);
  assert.deepEqual(scan(cwd, '--base', 'main').found, ['a.ts:2 bare-booleans']);
});

test('the scan works before the first commit, and says when it could not run', () => {
  assert.deepEqual(scan(project(null, { 'a.ts': 'f(true, true);' }).cwd).found, ['a.ts:1 bare-booleans']);
  const { cwd } = project({ 'x.txt': '' }, {});
  for (const args of [['--base', 'missing'], ['--base'], ['--fix']]) {
    const { status, stdout, stderr } = scan(cwd, ...args);
    assert.equal(status, 2);
    assert.equal(stdout, '');
    assert.match(stderr, /could not scan/);
  }
});

const read = (name) => readFileSync(join(skills, name, 'SKILL.md'), 'utf8').replaceAll('\r\n', '\n');
const stages = readdirSync(skills).filter((name) => name !== 'boring-code');

test('the conductor lists every stage, and each path uses only stages that exist', () => {
  const main = read('boring-code');
  const listed = [...main.matchAll(/^\| \*\*([a-z]+)\*\* \|/gm)].map(([, name]) => `boring-${name}`);
  assert.deepEqual(listed.toSorted(), stages);
  const paths = [...main.matchAll(/^\| .+ \| (.+ → .+) \|$/gm)];
  assert.ok(paths.length);
  for (const [, path] of paths) for (const name of path.split(' → ')) assert.ok(stages.includes(`boring-${name}`), name);
});

test('each stage says its question, what it delivers and when it is done', () => {
  for (const name of stages) {
    const text = read(name);
    for (const part of ['**Question:** ', '**Delivers:** ', '## Done when\n\n- [ ] ']) assert.ok(text.includes(part), `${name}: ${part}`);
    for (const [other] of text.matchAll(/\bboring-[a-z]+\b/g)) assert.ok(readdirSync(skills).includes(other), `${name} -> ${other}`);
  }
});
