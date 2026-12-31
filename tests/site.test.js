import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { build, ORIGIN, routes, skills } from '../site/build.js';

const out = build(mkdtempSync(join(tmpdir(), 'skills-site-')));
after(() => rmSync(out, { recursive: true, force: true }));
const read = (file) => readFileSync(join(out, file), 'utf8');
const pages = { pt: read('index.html'), en: read('en/index.html') };

test('the site lists every skill of this repository', () => {
  const plugins = new URL('../plugins/', import.meta.url);
  for (const plugin of readdirSync(plugins)) {
    for (const name of readdirSync(new URL(`${plugin}/skills/`, plugins))) {
      const listed = skills.find((skill) => skill.name === name);
      assert.ok(listed, `${name} is missing from site/skills.json`);
      assert.equal(listed.plugin, `${plugin}@whoisclebs-skills`);
      assert.ok(listed.url.endsWith(`/plugins/${plugin}/skills/${name}/SKILL.md`));
    }
  }
});

test('each skill has its text, its address and its three commands in both languages', () => {
  for (const [lang, html] of Object.entries(pages)) {
    for (const skill of skills) {
      assert.ok(html.includes(`<details class="skill" id="${skill.name}">`));
      for (const key of ['description', 'details']) assert.ok(skill[lang][key], `${skill.name} has no ${key} in ${lang}`);
      for (const route of routes(skill)) assert.ok(html.includes(route.command));
    }
  }
});

test('the commands for this repository match the README', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  for (const route of routes(skills.find((skill) => skill.name === 'draft-commit'))) assert.ok(readme.includes(route.command));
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
