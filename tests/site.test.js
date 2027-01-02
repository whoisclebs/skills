import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { build, findSkills, ORIGIN, routes } from '../site/build.js';
import worker, { compose } from '../site/worker.js';

const root = resolve(import.meta.dirname, '..');
const temp = mkdtempSync(join(tmpdir(), 'skills-site-'));
after(() => rmSync(temp, { recursive: true, force: true }));
const out = build(join(temp, 'site'));
const read = (file, from = out) => readFileSync(join(from, file), 'utf8');
/** The text of the commands in a page, without the tags that keep their words whole. */
const commandsIn = (html) => [...html.matchAll(/<div class="command"><pre[^>]*><code>(.*?)<\/code>/gs)].map(([, code]) => code.replace(/<[^>]+>/g, '').replaceAll('&quot;', '"'));
const pages = { pt: read('index.html'), en: read('en/index.html') };
const listed = (html) => [...html.matchAll(/<li class="row" id="([^"]+)" data-item=/g)].map(([, name]) => name);
const files = globSync('plugins/*/skills/*/SKILL.md', { cwd: root });

test('the site lists what people install from this repository and nothing else', () => {
  const all = files.map((file) => file.split(/[\\/]/)).map(([, plugin, , name]) => ({ plugin, name }));
  const names = all.filter(({ plugin, name }) => name === plugin || !all.some((other) => other.plugin === plugin && other.name === plugin)).map(({ name }) => name).sort();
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
  assert.ok(html.includes('<p lang="en">Text of explain-query &amp; more.</p>'));
  assert.ok(html.includes('type="search"') && html.includes('<h3 id="topic-docs">docs</h3>'), 'a plugin with no topic of its own uses its name');
  // Without a text of its own the page still opens, with the SKILL.md description and no empty sections.
  const page = read('explain-query/index.html', other);
  assert.ok(page.includes('<p class="sheet__lead" lang="en">Text of explain-query &amp; more.</p>'));
  assert.ok(commandsIn(page).includes('npx skills add whoisclebs/skills --skill explain-query'));
  assert.ok(commandsIn(page).some((command) => command.includes('claude plugin install sql@whoisclebs-skills')));
  assert.deepEqual(listed(page), ['review-migrations'], 'the others of the topic');
  assert.ok(!page.includes('id="problem"') && !page.includes('id="examples"') && !page.includes('undefined'));
});

test('boring-code is installed once, and lists its commands in the order of the flow, each with its SKILL.md', () => {
  const parts = ['requirements', 'modeling', 'architecture', 'reliability', 'testing', 'construction', 'release', 'debugging'].map((name) => `boring-${name}`);
  const command = 'npx skills add whoisclebs/skills/plugins/boring-code --skill "*"';
  for (const html of Object.values(pages)) for (const name of parts) assert.ok(html.includes(`hidden>${name}</span>`), 'the search finds the commands');
  for (const html of [read('boring-code/index.html'), read('en/boring-code/index.html')]) {
    assert.ok(commandsIn(html).includes(command));
    const list = /<ul class="commands">([\s\S]*?)<\/ul>/.exec(html)[1];
    const commands = ['boring-code', ...parts];
    assert.deepEqual([...list.matchAll(/<strong>([^<]+)<\/strong>/g)].map(([, name]) => name), commands);
    const links = (text) => [...text.matchAll(/href="[^"]+\/plugins\/boring-code\/skills\/([^/]+)\/SKILL\.md"/g)].map(([, name]) => name);
    assert.deepEqual(links(list), commands);
    assert.deepEqual(links(html), commands, 'the plugin itself has no SKILL.md');
  }
  const index = JSON.parse(read('.well-known/agent-skills/index.json')).skills.map(({ name }) => name);
  for (const name of parts) {
    assert.ok(index.includes(name), `an agent can still download ${name}`);
    assert.ok(!existsSync(join(out, name)), `${name} has no page of its own`);
  }
  for (const file of ['README.md', 'README.pt-BR.md', 'plugins/boring-code/README.md', 'plugins/boring-code/skills/boring-code/SKILL.md']) {
    assert.ok(readFileSync(join(root, file), 'utf8').includes(command), file);
  }
});

test('the commands match the README', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  for (const route of routes({ name: 'draft-commit', plugin: 'git-workflow' })) {
    assert.ok(readme.includes(route.command));
    for (const page of ['draft-commit', 'en/draft-commit']) assert.ok(commandsIn(read(`${page}/index.html`)).includes(route.command));
  }
});

test('every local file and anchor a page points to exists', () => {
  for (const page of globSync('**/*.html', { cwd: out })) {
    const html = read(page);
    for (const [, target] of html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) {
      if (target.startsWith('#')) assert.ok(html.includes(`id="${target.slice(1)}"`), target);
      else {
        const [path, anchor] = target.split('#');
        const file = path.endsWith('/') ? `${path}index.html` : path;
        assert.ok(existsSync(join(out, file)), `${page} -> ${target}`);
        if (anchor) assert.ok(read(file).includes(`id="${anchor}"`), `${page} -> ${target}`);
      }
    }
    assert.ok(!html.includes('undefined'), page);
  }
});

test('the pages declare their language, canonical address and translation', () => {
  assert.ok(pages.pt.includes('<html lang="pt-BR">') && pages.pt.includes(`rel="canonical" href="${ORIGIN}/"`));
  assert.ok(pages.en.includes('<html lang="en">') && pages.en.includes(`rel="canonical" href="${ORIGIN}/en/"`));
  for (const html of Object.values(pages)) assert.equal(html.match(/hreflang="(pt-BR|en|x-default)" href="https/g).length, 3);
});

const shell = {
  css: '/shell/shell.a1.css',
  js: '/shell/shell.b2.js',
  top: '<!--[--><a href="/">whoisclebs / skills</a><a href="{pt-BR}">PT</a><a href="{en}">EN</a>$&<!--]-->',
  bottom: '<!--[--><footer>$1</footer><!--]-->',
};

/** Stands in for Cloudflare: the built files on one side, whoisclebs.com on the other. */
function cloudflare(answer = (path) => (path.endsWith('.json') ? Response.json(shell) : new Response('body{}'))) {
  const asked = [];
  return {
    asked,
    SHELL: {
      fetch: async (url) => {
        asked.push(url);
        return answer(new URL(url).pathname);
      },
    },
    ASSETS: {
      fetch: async (request) => {
        if (request.headers.has('if-none-match')) return new Response(null, { status: 304 });
        const { pathname } = new URL(request.url);
        const file = join(out, pathname.endsWith('/') ? `${pathname}index.html` : pathname);
        const found = existsSync(file);
        const type = !found || file.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/plain';
        return new Response(readFileSync(found ? file : join(out, '404.html')), { status: found ? 200 : 404, headers: { 'content-type': type, etag: '"file"', 'x-frame-options': 'DENY' } });
      },
    },
  };
}
const visit = (env, path, init) => worker.fetch(new Request(`${ORIGIN}${path}`, init), env);

test('every page has the slots that the header and footer of whoisclebs.com go into', () => {
  for (const page of globSync('**/*.html', { cwd: out })) {
    const html = compose(read(page), shell);
    assert.ok(!html.includes('<!--shell-->') && !html.includes('class="links"'), page);
    assert.equal(html.match(/<main id="conteudo"/g).length, 1, 'the skip link of the shell leads here');
    assert.ok(html.includes('<link rel="stylesheet" href="/shell/shell.a1.css">\n<script src="/shell/shell.b2.js" defer></script>\n</head>'));
    assert.ok(html.includes('$&<!--]--></div>') && html.includes('<div data-shell="bottom"><!--[--><footer>$1</footer><!--]--></div>'), 'the HTML goes in as it came');
  }
});

test('the Worker adds the shell in the language of the page, and the switch stays on the skill', async () => {
  for (const [path, file] of [['/draft-commit/', 'pt-BR'], ['/en/draft-commit/', 'en']]) {
    const env = cloudflare();
    const response = await visit(env, path, { headers: { 'if-none-match': '"file"' } });
    const html = await response.text();
    assert.equal(response.status, 200, 'a page saved by the browser may have an old header: it is always sent again');
    assert.deepEqual(env.asked, [`https://whoisclebs.com/shell/${file}.json`]);
    assert.ok(html.includes('<a href="/draft-commit/">PT</a><a href="/en/draft-commit/">EN</a>'));
    assert.equal(response.headers.get('etag'), null);
    assert.equal(response.headers.get('x-frame-options'), 'DENY', 'the headers of the file are kept');
  }
});

test('the Worker serves the files of the shell and leaves other files alone', async () => {
  const env = cloudflare();
  assert.equal(await (await visit(env, '/shell/shell.a1.css')).text(), 'body{}');
  assert.ok((await (await visit(env, '/robots.txt')).text()).startsWith('User-agent'));
  assert.deepEqual(env.asked, ['https://whoisclebs.com/shell/shell.a1.css']);
});

test('a missing page is still a 404, with the shell', async () => {
  const response = await visit(cloudflare(), '/nothing/');
  assert.equal(response.status, 404);
  assert.ok((await response.text()).includes('whoisclebs / skills</a><a href="/">PT</a>'));
});

test('without whoisclebs.com the pages still open, with plain links', async (t) => {
  t.mock.method(console, 'error', () => {});
  const failures = [() => new Response('', { status: 503 }), () => { throw new Error('offline'); }, () => Response.json({ css: '/x.css' }), () => new Response('<html>')];
  for (const failure of failures) {
    const response = await visit(cloudflare(failure), '/draft-commit/');
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.ok(html.includes('<h1 class="dot">draft-commit</h1>') && html.includes('<a href="/">whoisclebs / skills</a><a href="/en/draft-commit/"'));
  }
  assert.equal(console.error.mock.callCount(), failures.length);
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
      assert.ok(html.includes(`data-pt="/${name}/" data-en="/en/${name}/"`) && html.includes(`<a href="/${other}${name}/" hreflang=`), 'the language switch stays on the skill');
      assert.ok(home.includes(`href="/${prefix}${name}/"`), 'the list links to the page');
      assert.ok(sitemap.includes(`<loc>${url}</loc>`));
      const [code, trail] = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)[1]);
      assert.equal(code.url, url);
      assert.equal(trail.itemListElement.at(-1).item, url);
      assert.equal(code.author.name, 'Clebson Augusto Fonseca');
    }
  }
  const html = read('draft-commit/index.html');
  for (const id of ['problem', 'when', 'examples', 'install']) assert.ok(html.includes(`<h2 id="${id}">`), id);
});

/** Reads the index as an agent would: resolves each address and checks the hash. */
function discover(from) {
  const index = JSON.parse(read('.well-known/agent-skills/index.json', from));
  assert.equal(index.$schema, 'https://schemas.agentskills.io/discovery/0.2.0/schema.json');
  return index.skills.map((skill) => {
    const file = join(from, new URL(skill.url, `${ORIGIN}/.well-known/agent-skills/index.json`).pathname);
    assert.equal(skill.digest, `sha256:${createHash('sha256').update(readFileSync(file)).digest('hex')}`);
    assert.ok(skill.description.length <= 1024);
    return { ...skill, file };
  });
}

test('agents find every skill from the domain alone, with a hash that matches the file', () => {
  const skills = discover(out);
  assert.deepEqual(skills.map((skill) => skill.name).sort(), files.map((file) => file.split(/[\\/]/).at(-2)).sort());
  const draft = skills.find((skill) => skill.name === 'draft-commit');
  assert.equal(draft.type, 'skill-md');
  assert.ok(readFileSync(draft.file, 'utf8').includes(`description: ${draft.description}`), 'the description is the one in SKILL.md');
});

test('a skill with scripts and references goes as an archive with the whole folder', () => {
  const plugins = join(temp, 'extra');
  const folder = join(plugins, 'docs', 'skills', 'with-script');
  const long = `references/${'deep/'.repeat(20)}guide.md`;
  const files = { 'SKILL.md': '---\nname: with-script\ndescription: Text.\n---\n\nRun scripts/run.sh.\n', 'scripts/run.sh': '#!/bin/sh\necho ok\n', 'assets/empty.txt': '', 'assets/block.bin': 'x'.repeat(512), [long]: 'Olá.\n' };
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(folder, path, '..'), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
  chmodSync(join(folder, 'scripts/run.sh'), 0o755);

  const [skill] = discover(build(join(temp, 'packed'), findSkills(plugins)));
  assert.equal(skill.type, 'archive');
  assert.equal(skill.url, '/.well-known/agent-skills/with-script.tar.gz');
  const unpacked = join(temp, 'unpacked');
  mkdirSync(unpacked);
  execFileSync('tar', ['-xzf', skill.file, '-C', unpacked]);
  assert.deepEqual(globSync('**/*.*', { cwd: unpacked }).map((path) => path.replaceAll('\\', '/')).sort(), Object.keys(files).sort());
  for (const [path, text] of Object.entries(files)) assert.equal(read(path, unpacked), text, path);
  if (process.platform !== 'win32') {
    assert.equal(statSync(join(unpacked, 'scripts/run.sh')).mode & 0o111, 0o111, 'scripts stay executable');
    symlinkSync('/etc/passwd', join(folder, 'link'));
    assert.throws(() => findSkills(plugins), /not a regular file/);
  }
});

test('a skill cannot take an address the site already uses', () => {
  const [skill] = findSkills(join(root, 'plugins'));
  for (const skills of [[{ ...skill, name: 'en' }], [{ ...skill, name: 'art' }], [{ ...skill, name: 'shell' }], [skill, skill]]) {
    assert.throws(() => build(join(temp, 'clash'), skills), /already in use/);
  }
});
