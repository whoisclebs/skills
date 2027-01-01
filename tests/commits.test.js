import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '..');

function run(cwd, command, args, valid) {
  const { status, stderr, error } = spawnSync(command, args, { cwd, encoding: 'utf8' });
  assert.ifError(error);
  if (valid) {
    assert.equal(status, 0, stderr);
  } else {
    assert.notEqual(status, 0, `Unexpected success: ${args.join(' ')}`);
    assert.match(stderr, /Invalid /);
  }
}

function cli(cwd, valid, ...args) {
  run(cwd, process.execPath, ['scripts/commits.js', ...args], valid);
}

function repository(t) {
  const dir = mkdtempSync(join(tmpdir(), 'skills-hooks-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const work = join(dir, 'work');
  const remote = join(dir, 'target.git');
  mkdirSync(work);
  cpSync(join(root, '.githooks'), join(work, '.githooks'), { recursive: true });
  // Resolve the real script's ESM imports from the installed project.
  symlinkSync(join(root, 'scripts'), join(work, 'scripts'), 'junction');
  const git = (...args) => run(work, 'git', args, true);
  const reject = (...args) => run(work, 'git', args, false);
  git('init', '--bare', remote);
  git('init', '-b', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'commit.gpgSign', 'false');
  git('config', 'core.hooksPath', '.githooks');
  return { work, remote, git, reject };
}

test('check PR titles with the same policy as commit subjects', () => {
  for (const title of [
    'feat: add skill', 'fix(api/v2)!: change output', 'chore(deps): bump action',
    'docs: ' + 'x'.repeat(94), 'feat!: change input', 'revert: undo follow-up',
  ]) cli(root, true, 'title', title);
  for (const title of [
    '', 'wip', 'add: a', 'fix(): empty', 'fix(UPPER): subject', 'docs: ', 'fix:  a',
    'fix: a.', 'fix: a ', 'feat: wrong\nline', 'docs: ' + 'x'.repeat(95),
    'Merge pull request #1 from user/topic', 'v1.2.3', 'fixup! bad message',
  ]) cli(root, false, 'title', title);
});

test('commit-msg and pre-push reject invalid commits even below a valid tip', t => {
  const { work, remote, git, reject } = repository(t);
  reject('commit', '--allow-empty', '-m', 'oops');
  git('commit', '--allow-empty', '-m', 'feat: create skill', '-m', 'Long body.');
  git('branch', 'good');
  git('commit', '--allow-empty', '--no-verify', '-m', 'oops');
  git('commit', '--allow-empty', '-m', 'docs: explain skill');
  cli(work, false, 'range', '0'.repeat(40), 'HEAD');
  cli(work, true, 'range', 'HEAD~1', 'HEAD');
  reject('push', remote, 'good', 'main');
  git('push', remote, 'good');
  git('push', remote, ':good');
});

test('skip merges but validate commits on merged branches', t => {
  const { work, remote, git, reject } = repository(t);
  git('commit', '--allow-empty', '-m', 'chore: start');
  git('switch', '-c', 'topic');
  git('commit', '--allow-empty', '-m', 'feat: branch');
  git('switch', 'main');
  git('commit', '--allow-empty', '-m', 'fix: main');
  git('push', remote, 'main');
  cli(work, true, 'range', 'main', 'topic');
  git('merge', '--no-verify', '--no-ff', '-m', 'Merge pull request #10 from user/topic', 'topic');
  git('push', remote, 'main');

  git('switch', '-c', 'invalid');
  git('commit', '--allow-empty', '--no-verify', '-m', 'Merge pull request #11 from user/topic');
  git('switch', 'main');
  git('merge', '--no-verify', '--no-ff', '-m', 'chore: merge invalid branch', 'invalid');
  reject('push', remote, 'main');
});
