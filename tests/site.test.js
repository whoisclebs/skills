import assert from 'node:assert/strict';
import { existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { build, findSkills, ORIGIN, routes } from '../site/build.js';

const root = resolve(import.meta.dirname, '..');
const temp = mkdtempSync(join(tmpdir(), 'skills-site-'));
after(() => rmSync(temp, { recursive: true, force: true }));
const out = build(join(temp, 'site'));
const read = (file, from = out) => readFileSync(join(from, file), 'utf8');
const pages = { pt: read('index.html'), en: read('en/index.html') };
const listed = (html) => [...html.matchAll(/<details class="skill" id="([^"]+)">/g)].map(([, name]) => name);
const files = globSync('plugins/*/skills/*/SKILL.md', { cwd: root });

test('the site lists the skills of this repository and no others', () => {
  const names = files.map((file) => file.split(/[\\/]/).at(-2)).sort();
  assert.ok(names.length);
  for (const html of Object.values(pages)) assert.deepEqual(listed(html).sort(), names);
});

test('a new SKILL.md appears without touching the site', () => {
  const plugins = join(temp, 'plugins');
  for (const [plugin, name] of [['sql', 'review-migrations'], ['sql', 'explain-query'], ['docs', 'write-changelog'], ['docs', 'fix-links']]) {
    mkdirSync(join(plugins, plugin, 'skills', name), { recursive: true });
    writeFileSync(join(plugins, plugin, 'skills', name, 'SKILL.md'), `---\nname: ${name}\ndescription: Text of ${name} & more.\n---\n\nDo it.\n`);
  }
  const skills = findSkills(plugins, { 'fix-links': { pt: { description: 'Conserta links.' } } });
  const other = build(join(temp, 'other'), skills);
  const html = read('index.html', other);
  assert.deepEqual(listed(html), ['fix-links', 'write-changelog', 'explain-query', 'review-migrations']);
  assert.ok(html.includes('Conserta links.'));
  assert.ok(html.includes('<span class="skill__line" lang="en">Text of explain-query &amp; more.</span>'));
  assert.ok(html.includes('claude plugin install sql@whoisclebs-skills'));
  assert.ok(html.includes('type="search"') && html.includes('data-topic-filter="docs"'));
});

test('the commands match the README', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  for (const route of routes({ name: 'draft-commit', plugin: 'git-workflow' })) {
    assert.ok(readme.includes(route.command));
    for (const html of Object.values(pages)) assert.ok(html.includes(route.command));
  }
});

test('every local file and anchor a page points to exists', () => {
  for (const page of ['index.html', 'en/index.html', '404.html', 'en/404.html']) {
    const html = read(page);
    for (const [, target] of html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) {
      if (target.startsWith('#')) assert.ok(html.includes(`id="${target.slice(1)}"`), target);
      else assert.ok(existsSync(join(out, target.endsWith('/') ? `${target}index.html` : target)), `${page} -> ${target}`);
    }
    assert.ok(!html.includes('undefined'), page);
  }
});

test('the pages declare their language, canonical address and translation', () => {
  assert.ok(pages.pt.includes('<html lang="pt-BR">') && pages.pt.includes(`rel="canonical" href="${ORIGIN}/"`));
  assert.ok(pages.en.includes('<html lang="en">') && pages.en.includes(`rel="canonical" href="${ORIGIN}/en/"`));
  for (const html of Object.values(pages)) assert.equal(html.match(/hreflang="(pt-BR|en|x-default)" href="https/g).length, 3);
});

test('the logo reads whoisclebs / skills and leads to the start of this site', () => {
  assert.ok(pages.pt.includes('<a class="brand" href="/" aria-label="whoisclebs / skills">'));
  assert.ok(pages.en.includes('<a class="brand" href="/en/" aria-label="whoisclebs / skills">'));
});

test('GitHub is an icon next to the contact button, and a link in the menu for small screens', () => {
  for (const html of Object.values(pages)) {
    assert.match(html, /<a class="round top__github" href="https:\/\/github\.com\/whoisclebs[^"]*" aria-label="GitHub"[^>]*>.*<\/a>\n<a class="button button--ink top__contact"/);
    assert.match(html, /<a class="menu__link" href="https:\/\/github\.com\/whoisclebs[^"]*"><svg.*<\/svg>GitHub<\/a>/);
    assert.ok(!html.includes('>Git</a>'));
  }
});

test('the site answers /favicon.ico, which browsers ask for on their own', () => {
  assert.deepEqual([...readFileSync(join(out, 'favicon.ico')).subarray(0, 4)], [0, 0, 1, 0]);
});
