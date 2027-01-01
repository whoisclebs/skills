import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n');
const locales = ['README.pt-BR.md', ...['zh-CN', 'ja', 'es', 'ru', 'ko'].map(code => 'docs/i18n/README.' + code + '.md')];
const english = read('README.md');
const blocks = text => text.match(/\x60{3}[\s\S]*?\x60{3}/g);

test('the localized quick starts match the English examples and commands', () => {
  const section = english.match(/## Try draft-commit([\s\S]+?)## Contribute/);
  assert.ok(section, 'Check the source boundaries when renaming README sections');
  const hash = createHash('sha256').update(section[1]).digest('hex');
  for (const file of locales) {
    const text = read(file);
    assert.deepEqual(blocks(text), blocks(section[1]), file);
    assert.ok(text.includes('<!-- source: ' + hash + ' -->'), file + ': review against ' + hash);
  }
});

test('all editions link to each other and local community resources exist', () => {
  const editions = ['README.md', ...locales];
  const guides = readdirSync(join(root, 'docs')).filter(n => n.endsWith('.md')).map(n => 'docs/' + n);
  for (const file of [...editions, ...guides, 'SUPPORT.md', 'ROADMAP.md', 'GOVERNANCE.md', 'CONTRIBUTING.md', 'docs/i18n/README.md']) {
    const text = read(file).replace(/\x60{3}[\s\S]*?\x60{3}/g, '');
    const targets = new Set();
    for (const [, href] of text.matchAll(/(?:\]\(|(?:href|src|srcset)=")([^"\s)]+)/g)) {
      if (href.startsWith('https://github.com/whoisclebs/skills/issues/new?template=')) {
        const form = new URL(href).searchParams.get('template');
        assert.ok(existsSync(join(root, '.github/ISSUE_TEMPLATE', form)), form);
      }
      if (/^(?:[a-z]+:|#)/i.test(href)) continue;
      const target = resolve(root, dirname(file), href.split('#')[0]);
      assert.ok(existsSync(target), file + ': ' + href);
      targets.add(target);
    }
    if (editions.includes(file)) {
      for (const other of editions) {
        if (file !== other) assert.ok(targets.has(resolve(root, other)), file + ' -> ' + other);
      }
    }
  }
});
