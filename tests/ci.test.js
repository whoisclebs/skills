import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import { checkScan } from '../scripts/check-scan.js';

const root = resolve(import.meta.dirname, '..');
const read = file => readFileSync(resolve(root, file), 'utf8');
const json = file => JSON.parse(read(file));
const { jobs } = parse(read('.github/workflows/ci.yml'));

test('the branch ruleset and release job require the same GitHub Actions checks', () => {
  const { rules } = json('.github/rulesets/main.json');
  const rule = type => rules.find(item => item.type === type).parameters;
  const checks = rule('required_status_checks').required_status_checks;
  const names = jobs.release.needs.map(id => jobs[id].name);
  assert.deepEqual(checks.map(check => check.context).sort(), names.sort());
  assert.ok(checks.every(check => check.integration_id === 15368));
  assert.deepEqual(rule('pull_request').allowed_merge_methods, ['rebase']);
});

test('the release manifest tracks VERSION and both plugin formats', () => {
  const { packages } = json('release-please-config.json');
  const config = packages['.'];
  assert.equal(config['release-type'], 'simple');
  assert.equal(config['include-component-in-tag'], false);
  assert.equal(config['version-file'], 'VERSION');
  const version = read('VERSION').trim();
  assert.equal(json('.release-please-manifest.json')['.'], version);
  const paths = config['extra-files'].flatMap(file => {
    assert.equal(file.type, 'json');
    assert.equal(file.jsonpath, '$.version');
    return file.glob ? globSync(file.path, { cwd: root }) : [file.path];
  });
  const expected = globSync('plugins/*', { cwd: root })
    .flatMap(dir => [dir + '/plugin.json', dir + '/.claude-plugin/plugin.json']);
  assert.deepEqual(paths.map(path => path.replaceAll('\\', '/')).sort(),
    expected.map(path => path.replaceAll('\\', '/')).sort());
  for (const path of paths) assert.equal(json(path).version, version);
});

test('Trivy must actually include npm tooling in its vulnerability scan', () => {
  const manifest = { dependencies: { core: '1' }, devDependencies: { linter: '2' } };
  const npm = { Target: 'package-lock.json', Type: 'npm', Packages: [{ Name: 'core' }] };
  assert.throws(() => checkScan({}, manifest), /package-lock.json/);
  assert.throws(() => checkScan({ Results: [npm] }, manifest), /skipped dependencies: linter/);
  npm.Packages.push({ Name: 'linter' });
  assert.equal(checkScan({ Results: [npm] }, manifest), 2);
});
