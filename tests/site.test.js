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
  // Without a text of its own the page still opens, with the SKILL.md description and no empty sections.
  const page = read('explain-query/index.html', other);
  assert.ok(page.includes('<p class="sheet__lead" lang="en">Text of explain-query &amp; more.</p>'));
  assert.ok(page.includes('npx skills add whoisclebs/skills --skill explain-query'));
  assert.ok(!page.includes('id="problem"') && !page.includes('id="examples"') && !page.includes('undefined'));
});

test('the commands match the README', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  for (const route of routes({ name: 'draft-commit', plugin: 'git-workflow' })) {
    assert.ok(readme.includes(route.command));
    for (const html of Object.values(pages)) assert.ok(html.includes(route.command));
  }
});

test('every local file and anchor a page points to exists', () => {
  for (const page of globSync('**/*.html', { cwd: out })) {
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

test('each skill has its own page, with the problem, examples and how to install it', () => {
  const sitemap = read('sitemap.xml');
  for (const name of listed(pages.pt)) {
    for (const [prefix, other, lang, home] of [['', 'en/', 'pt-BR', pages.pt], ['en/', '', 'en', pages.en]]) {
      const html = read(`${prefix}${name}/index.html`);
      const url = `${ORIGIN}/${prefix}${name}/`;
      assert.ok(html.includes(`<html lang="${lang}">`) && html.includes(`rel="canonical" href="${url}"`));
      assert.ok(html.includes(`<h1 class="dot">${name}</h1>`));
      assert.ok(html.includes(`<li><a href="/${other}${name}/" hreflang=`), 'the language switch stays on the skill');
      assert.ok(home.includes(`href="/${prefix}${name}/"`), 'the list links to the page');
      assert.ok(sitemap.includes(`<loc>${url}</loc>`));
      const [code, trail] = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)[1]);
      assert.equal(code.url, url);
      assert.equal(trail.itemListElement.at(-1).item, url);
      assert.equal(code.author.name, 'Clebson Augusto Fonseca');
    }
  }
  const html = read('draft-commit/index.html');
  for (const id of ['problem', 'examples', 'install']) assert.ok(html.includes(`<h2 id="${id}">`), id);
});

test('a skill cannot take an address the site already uses', () => {
  const [skill] = findSkills(join(root, 'plugins'));
  for (const skills of [[{ ...skill, name: 'en' }], [{ ...skill, name: 'art' }], [skill, skill]]) {
    assert.throws(() => build(join(temp, 'clash'), skills), /already in use/);
  }
});
