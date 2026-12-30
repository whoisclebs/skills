import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import Ajv from 'ajv';
import { parse as parseYaml } from 'yaml';

const marketplace = 'whoisclebs-skills';
const pluginSchema = 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';
const stable = /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/;
const name = { type: 'string', maxLength: 64, pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' };
const text = { type: 'string', pattern: '\\S' };
const ajv = new Ajv({ strict: true, allErrors: true });

const validSkill = ajv.compile({
  type: 'object',
  additionalProperties: false,
  required: ['name', 'description'],
  properties: {
    name,
    description: { ...text, maxLength: 1024 },
    license: text,
    compatibility: { ...text, maxLength: 500 },
    metadata: { type: 'object', additionalProperties: { type: 'string' } },
    'allowed-tools': text,
  },
});

const validPlugin = ajv.compile({
  type: 'object',
  additionalProperties: false,
  required: ['$schema', 'name', 'version', 'description', 'author'],
  properties: {
    $schema: { const: pluginSchema },
    name,
    version: { type: 'string', pattern: stable.source },
    description: text,
    author: {
      type: 'object',
      additionalProperties: false,
      required: ['name'],
      properties: { name: text, url: text, email: text },
    },
    homepage: text,
    repository: text,
    license: text,
    keywords: { type: 'array', items: text },
    extensions: { type: 'object', additionalProperties: { type: 'object' } },
  },
});

function validate(file, folder, data, check) {
  if (!check(data)) throw new Error(`${file}: ${ajv.errorsText(check.errors)}`);
  if (data.name !== folder) throw new Error(`${file}: name must match ${folder}`);
}

function checkSkill(file, folder) {
  const content = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(content);
  if (!match?.[2].trim()) throw new Error(`${file}: missing frontmatter or instructions`);
  let metadata;
  try {
    metadata = parseYaml(match[1], { maxAliasCount: 0 });
  } catch (error) {
    throw new Error(`${file}: ${error.message}`, { cause: error });
  }
  validate(file, folder, metadata, validSkill);
}

function rejectLink(path) {
  if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error(`Symlink not permitted: ${path}`);
  }
}

function generate(root, version) {
  const codex = { name: marketplace, interface: { displayName: 'whoisclebs Skills' }, plugins: [] };
  const claude = {
    name: marketplace,
    owner: { name: 'whoisclebs' },
    metadata: { description: 'Portable agent skills for everyday software development.' },
    plugins: [],
  };
  const vercel = { $schema: 'https://skills.sh/schemas/skills.sh.schema.json', paths: [] };
  const files = new Map([
    ['.agents/plugins/marketplace.json', codex],
    ['.claude-plugin/marketplace.json', claude],
    ['skills.sh.json', vercel],
  ]);

  const packages = join(root, 'plugins');
  rejectLink(packages);
  const entries = readdirSync(packages, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (entry.isSymbolicLink()) throw new Error(`Symlink not permitted: ${join(entry.parentPath, entry.name)}`);
  }
  const seen = new Set();
  for (const folder of readdirSync(packages).sort()) {
    const dir = `plugins/${folder}`;
    const manifest = `${dir}/plugin.json`;
    const plugin = JSON.parse(readFileSync(join(root, manifest), 'utf8'));
    validate(manifest, folder, plugin, validPlugin);
    const { name, description, author } = plugin;
    files.set(manifest, { ...plugin, version });
    files.set(`${dir}/.claude-plugin/plugin.json`, { name, version, description, author });
    const source = `./${dir}`;
    claude.plugins.push({ name, source, description });
    codex.plugins.push({
      name,
      source: { source: 'local', path: source },
      policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
      category: 'Productivity',
    });
    vercel.paths.push(`${source}/skills`);
    const skills = join(root, dir, 'skills');
    const folders = readdirSync(skills).sort();
    if (!folders.length) throw new Error(`${name}: no skills`);
    for (const skill of folders) {
      checkSkill(join(skills, skill, 'SKILL.md'), skill);
      if (seen.has(skill)) throw new Error(`Duplicate skill: ${skill}`);
      seen.add(skill);
    }
  }
  if (!seen.size) throw new Error('Empty marketplace');
  if (entries.filter(entry => entry.name === 'SKILL.md').length !== seen.size) {
    throw new Error('Unexpected nested SKILL.md');
  }
  return files;
}

export function sync(root, { write = false } = {}) {
  const version = readFileSync(join(root, 'VERSION'), 'utf8').trim();
  if (!stable.test(version)) throw new Error('VERSION must be stable X.Y.Z');
  const files = generate(root, version);
  // Check every destination before writing, including generated directories outside plugins/.
  for (const path of ['.agents', '.agents/plugins', '.claude-plugin', ...files.keys()]) {
    rejectLink(join(root, path));
  }
  for (const [path, data] of files) {
    const file = join(root, path);
    const expected = JSON.stringify(data, null, 2) + '\n';
    if (existsSync(file) && readFileSync(file, 'utf8') === expected) continue;
    if (!write) throw new Error(`Stale ${path}. Run node scripts/catalog.js --write`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, expected);
  }
}

if (process.argv[1] === import.meta.filename) {
  try {
    const { values } = parseArgs({ options: { write: { type: 'boolean' } } });
    sync(resolve(import.meta.dirname, '..'), values);
    console.log('Marketplace validation passed');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
