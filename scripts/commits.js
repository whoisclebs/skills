import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import lint from '@commitlint/lint';
import config from '../commitlint.config.js';

const zero = /^(?:0{40}|0{64})$/;
const subject = message => message.split(/\r?\n/, 1)[0];

async function checkTitle(title, source) {
  if (!title?.trim() || /[\r\n]/.test(title)) {
    throw new Error(`Invalid ${source}. Expected one nonempty line.`);
  }
  const result = await lint(title, config.rules, {
    defaultIgnores: config.defaultIgnores,
    parserOpts: config.parserPreset.parserOpts,
  });
  if (!result.valid) {
    const issues = result.errors.map(error => error.message).join(', ');
    throw new Error(`Invalid ${source}: ${issues}. Example: feat(git): add a skill`);
  }
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function resolve(ref) {
  return git('rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`).trim();
}

async function checkRange(base, head) {
  const tip = resolve(head);
  const range = zero.test(base) ? tip : `${resolve(base)}..${tip}`;
  // %s folds later lines into the subject. Read the first line of %B instead.
  const fields = git('log', '--no-merges', '-z', '--no-show-signature', '--format=%H%x00%B', range, '--').split('\0');
  for (let i = 0; i + 1 < fields.length; i += 2) {
    await checkTitle(subject(fields[i + 1]), `commit ${fields[i].slice(0, 12)}`);
  }
}

async function main([command, first, second]) {
  switch (command) {
    case 'title':
      return checkTitle(first, 'title');
    case 'range':
      return checkRange(first, second);
    case 'commit-msg':
      return checkTitle(subject(readFileSync(first, 'utf8')), 'commit subject');
    case 'pre-push':
      for (const line of readFileSync(0, 'utf8').split(/\r?\n/).filter(Boolean)) {
        const [, local, , remote] = line.split(' ');
        if (!zero.test(local)) await checkRange(remote, local); // Skip deletions.
      }
      break;
    default:
      throw new Error('Expected title <subject>, range <base> <head>, commit-msg <file> or pre-push.');
  }
}

main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
