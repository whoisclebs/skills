#!/usr/bin/env node
/**
 * Scans the lines a Git change adds for mistakes that a pattern can spot. Reads only, and runs nothing from the project.
 *
 * Usage: node scan.mjs [--base <ref>]
 *   Without --base, covers staged, unstaged and untracked changes. With it, covers everything since the branch left <ref>.
 *
 * Exit code: 0 no findings, 1 findings, 2 could not scan.
 * shortcut: patterns, not a parser, so nested blocks can be missed. Move to a real linter rule if one gets noisy.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const C_LIKE = /\.(?:[cm]?[jt]sx?|java|kt|cs)$/;
const SCRIPT = /\.(?:[cm]?[jt]sx?|vue|svelte)$/;
const PYTHON = /\.py$/;
const GO = /\.go$/;
const SQL = /\.sql$/;
const CODE = /\.(?:[cm]?[jt]sx?|vue|svelte|java|kt|cs|py|go|rb|php)$/;

/** Tests swallow errors, skip timeouts and pass bare flags on purpose. */
const TEST = /(?:^|\/)(?:tests?|__tests__|spec)\/|[._](?:test|spec)\.\w+$|_test\.(?:go|py)$|(?:^|\/)test_[^/]*\.py$/;

const EMPTY = String.raw`(?:null|undefined|None|nil|false|False|0|""|''|\[\]|\{\}|Optional\.empty\(\)|(?:List|Map|Set)\.of\(\)|Collections\.empty\w+\(\))`;
const ONLY_EMPTY_RETURN = new RegExp(String.raw`^(?:return(?:\s+\(?${EMPTY}\)?)?\s*;?)?$`);
const LOG_CALL = /^\s*(?:console|log|logger|logging|Log|LOG|_logger|this\.logger|self\.logger)\.\w+\(.*\)\s*;?\s*$/gm;

/** True when a handler only logs the error or swaps it for an empty value. A comment counts as a stated reason. */
function hides(body) {
  const rest = body.replace(LOG_CALL, '').trim();
  return rest === 'pass' || ONLY_EMPTY_RETURN.test(rest);
}

/** The text between the parenthesis at `open` and its pair, or null if it never closes. */
function argumentsAt(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    if (text[i] === ')' && (depth -= 1) === 0) return text.slice(open + 1, i);
  }
  return null;
}

const rules = [
  {
    id: 'hidden-failure',
    files: C_LIKE,
    fix: 'handle it, rethrow it or return a typed error',
    *find(text) {
      for (const match of text.matchAll(/\bcatch\s*(?:\([^)]*\))?\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)) if (hides(match[1])) yield match;
      yield* text.matchAll(new RegExp(String.raw`\.catch\(\s*(?:\(\s*\w*\s*\)|\w+)\s*=>\s*(?:\(?${EMPTY}\)?|\{\s*\})\s*\)`, 'g'));
      yield* text.matchAll(new RegExp(String.raw`\bdefault\s*(?::|->|=>)\s*(?:\{\s*)?(?:return\s+)?${EMPTY}\s*;(?!\s*//)`, 'g'));
    },
  },
  {
    id: 'hidden-failure',
    files: PYTHON,
    fix: 'catch a specific error, or let it pass',
    *find(text) {
      // Only broad handlers: catching KeyError to return None is usually on purpose.
      for (const match of text.matchAll(/^([ \t]*)except(?:\s+\(?(?:Base)?Exception\)?(?:\s+as\s+\w+)?)?\s*:[ \t]*(.*(?:\r?\n(?:\1[ \t]+.*|[ \t]*(?=\r?\n)))*)/gm)) if (hides(match[2])) yield match;
    },
  },
  {
    id: 'hidden-failure',
    files: GO,
    fix: 'return the error, wrapped with context',
    *find(text) {
      for (const match of text.matchAll(/\bif\s+(?:[^{}\n]*;\s*)?err\s*!=\s*nil\s*\{([^{}]*)\}/g)) {
        const code = match[1].replace(/^\s*(?:log|slog|logger|fmt)\.\w+\(.*\)\s*$/gm, '').trim();
        if (/^(?:return(?:\s+(?:nil|false|0|""|\w+\{\}),)?(?:\s+nil)?)?$/.test(code)) yield match;
      }
    },
  },
  {
    id: 'no-timeout',
    files: SCRIPT,
    fix: 'pass signal: AbortSignal.timeout(ms)',
    *find(text) {
      for (const match of text.matchAll(/(?<![\w.$])fetch\(/g)) {
        if (/(?:function|async)\s+$/.test(text.slice(0, match.index))) continue;
        const args = argumentsAt(text, match.index + match[0].length - 1);
        if (args === null) continue;
        // Options in a variable or a spread may already carry the signal, so only a visible absence counts.
        const options = /,\s*(\{[\s\S]*)$/.exec(args)?.[1];
        const unknown = options === undefined && /,\s*[\w.]+\s*$/.test(args);
        if (!unknown && !/\bsignal\b|\.\.\./.test(options ?? '')) yield match;
      }
    },
  },
  {
    id: 'no-timeout',
    files: PYTHON,
    fix: 'pass timeout=',
    *find(text) {
      for (const match of text.matchAll(/\brequests\.(?:get|post|put|patch|delete|head|request)\(/g)) {
        const args = argumentsAt(text, match.index + match[0].length - 1);
        if (args !== null && !/\btimeout\s*=|\*\*/.test(args)) yield match;
      }
    },
  },
  {
    id: 'no-timeout',
    files: GO,
    fix: 'use an http.Client with a Timeout, or a request with a context',
    find: (text) => text.matchAll(/\bhttp\.(?:Get|Post|PostForm|Head)\(/g),
  },
  {
    id: 'new-key-per-attempt',
    files: CODE,
    fix: 'derive the key from the operation, or store it before the first attempt',
    find: (text) => text.matchAll(/idempotency[-_ ]?key["'\]]*\s*(?:[:=,]|=>|:=)\s*(?:str\(|`\$\{)?\s*(?:crypto\.|uuid\.)?(?:randomUUID|uuid[v]?[147]?|nanoid|New(?:String)?|UUID\.randomUUID)\s*\(/gi),
  },
  {
    id: 'bare-booleans',
    files: CODE,
    fix: 'name them: an options object, keyword arguments or an enum',
    *find(text) {
      for (const match of text.matchAll(/[\w$]\(([^()\n]*)\)/g)) {
        if (match[1].split(',').filter((value) => /^\s*(?:true|false)\s*$/i.test(value)).length > 1) yield match;
      }
    },
  },
  {
    id: 'one-step-migration',
    files: SQL,
    skip: /(?:^|[/._-])(?:down|rollback|revert|undo)(?:[/._-]|$)/i,
    fix: 'on a live database, expand, migrate and contract in separate deploys',
    find: (text) => text.replace(/--.*/g, (comment) => ' '.repeat(comment.length)).matchAll(/\b(?:DROP\s+(?:TABLE|COLUMN)|RENAME\s+(?:COLUMN|TO)|ALTER\s+COLUMN\s+\S+\s+(?:SET\s+NOT\s+NULL|(?:SET\s+DATA\s+)?TYPE))\b/gi),
  },
];

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });

/** The added line numbers of each changed file. A new file maps to null, which means every line. */
function changedLines(base) {
  const files = new Map();
  let current;
  const diff = git('-c', 'core.quotePath=false', 'diff', '--unified=0', '--no-color', '--no-ext-diff', '--no-textconv', '--no-prefix', '--diff-filter=d', base, '--');
  for (const line of diff.split('\n')) {
    const hunk = /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (line.startsWith('+++ ')) files.set(line.slice(4).replace(/\t$/, ''), (current = new Set()));
    else if (hunk) for (let i = 0; i < Number(hunk[2] ?? 1); i += 1) current.add(Number(hunk[1]) + i);
  }
  for (const file of git('ls-files', '--others', '--exclude-standard', '-z').split('\0')) if (file) files.set(file, null);
  return files;
}

function scan(file, text, added) {
  const findings = [];
  for (const rule of rules) {
    if (!rule.files.test(file) || rule.skip?.test(file)) continue;
    for (const match of rule.find(text)) {
      const first = text.slice(0, match.index).split('\n').length;
      const last = first + match[0].trimEnd().split('\n').length - 1;
      let touched = added === null;
      for (let line = first; !touched && line <= last; line += 1) touched = added.has(line);
      if (touched) findings.push({ line: first, text: `${file}:${first} ${rule.id}: ${rule.fix}` });
    }
  }
  return findings.sort((a, b) => a.line - b.line).map((finding) => finding.text);
}

function startingPoint(ref) {
  if (ref) return git('merge-base', '--end-of-options', ref, 'HEAD').trim();
  try {
    return git('rev-parse', '--verify', '--quiet', 'HEAD').trim();
  } catch {
    return git('hash-object', '-t', 'tree', '--stdin').trim(); // no commit yet: compare with the empty tree
  }
}

try {
  const [flag, ref, ...rest] = process.argv.slice(2);
  if (flag !== undefined && (flag !== '--base' || !ref || rest.length)) throw new Error('Usage: node scan.mjs [--base <ref>]');
  process.chdir(git('rev-parse', '--show-toplevel').trim());
  const files = [...changedLines(startingPoint(ref))].filter(([file]) => (CODE.test(file) || SQL.test(file)) && !TEST.test(file));
  const findings = files.flatMap(([file, added]) => scan(file, readFileSync(join('.', file), 'utf8'), added));
  for (const finding of findings) console.log(finding);
  console.log(`boring-code: ${findings.length} finding(s) in ${files.length} changed file(s)`);
  process.exitCode = findings.length ? 1 : 0;
} catch (error) {
  console.error(`boring-code: could not scan. ${(error.stderr || error.message).toString().trim()}`);
  process.exitCode = 2;
}
