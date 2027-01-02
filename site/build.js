/**
 * Builds skills.whoisclebs.com into `site/dist`: the list and one page per skill, in two languages, a 404 page, the
 * sitemap, the headers and the index that agents read to find the skills.
 * The header, menu and footer are not here: whoisclebs.com publishes them and `worker.js` adds them to each page.
 * The skills are read from `plugins/`, so a new SKILL.md shows up without touching the site. `site/texts.json` can
 * give a skill a shorter text, a Portuguese one, the problem it solves and examples; without it, the pages use the
 * description in SKILL.md.
 *
 * Usage: node site/build.js [output folder]
 */
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { parse as parseYaml } from 'yaml';

const here = dirname(fileURLToPath(import.meta.url));
const read = (file) => readFileSync(join(here, file), 'utf8');

export const ORIGIN = 'https://skills.whoisclebs.com';
const MAIN = 'https://whoisclebs.com';
const AUTHOR = 'Clebson Augusto Fonseca';

const REPOSITORY = 'whoisclebs/skills';
const MARKETPLACE = 'whoisclebs-skills';
/** Below this many skills, a search box is only in the way. */
const SEARCH_FROM = 4;
/** And below this many topics, so are the links that jump to each one. */
const TOPICS_FROM = 4;

/** Where agents look for the skills of a domain: https://github.com/cloudflare/agent-skills-discovery-rfc (draft 0.2.0). */
const DISCOVERY = '/.well-known/agent-skills';

/** The files of a skill, sorted by path. A link could lead out of the folder, so it is refused. */
function filesOf(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true }).filter((entry) => !entry.isDirectory()).map((entry) => {
    const file = join(entry.parentPath, entry.name);
    if (!entry.isFile()) throw new Error(`${file} is not a regular file`);
    return { path: relative(directory, file).split(sep).join('/'), content: readFileSync(file), executable: (statSync(file).mode & 0o100) !== 0 };
  }).sort((a, b) => (a.path < b.path ? -1 : 1));
}

/**
 * Every skill in a `plugins` folder, sorted by plugin and name. `scripts/catalog.js` validates these files.
 * A skill named after its plugin is the one people install. The others are its parts, in the order of `texts`.
 */
export function findSkills(plugins, texts = {}) {
  return readdirSync(plugins).sort().flatMap((plugin) => {
    const skills = readdirSync(join(plugins, plugin, 'skills')).sort().map((folder) => {
      const directory = join(plugins, plugin, 'skills', folder);
      const source = readFileSync(join(directory, 'SKILL.md'), 'utf8').replaceAll('\r\n', '\n');
      const { name, description } = parseYaml(/^---\n([\s\S]*?)\n---\n/.exec(source)[1]);
      const original = { description, original: true };
      return {
        name,
        plugin,
        description,
        files: filesOf(directory),
        url: `https://github.com/${REPOSITORY}/blob/main/plugins/${plugin}/skills/${folder}/SKILL.md`,
        pt: texts[name]?.pt ?? original,
        en: texts[name]?.en ?? original,
      };
    });
    const main = skills.find(({ name }) => name === plugin);
    if (!main) return skills;
    const order = Object.keys(texts);
    const parts = skills.filter((skill) => skill !== main).map((skill) => ({ ...skill, part: true }))
      .sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
    return [{ ...main, parts }, ...parts];
  });
}

/**
 * The three ways to install a skill. The plugin routes install the whole plugin, not only this skill.
 * The Skills CLI does the same for a skill that has parts.
 */
export function routes({ name, plugin, parts }) {
  return [
    parts
      ? { client: 'Skills CLI', plugin, command: `npx skills add ${REPOSITORY}/plugins/${plugin} --skill "*"` }
      : { client: 'Skills CLI', command: `npx skills add ${REPOSITORY} --skill ${name}` },
    { client: 'Claude Code', plugin, command: `claude plugin marketplace add ${REPOSITORY}\nclaude plugin install ${plugin}@${MARKETPLACE}` },
    { client: 'Codex', plugin, command: `codex plugin marketplace add ${REPOSITORY}\ncodex plugin add ${plugin}@${MARKETPLACE}` },
  ];
}

const strings = {
  pt: {
    lang: 'pt-BR',
    path: '/',
    title: 'Skills para agentes de código | whoisclebs',
    description: 'Uma skill é um texto que o agente de código lê antes de fazer uma tarefa. Estas são as que eu escrevi.',
    art: 'O Curioso testa um encaixe no cubo azul ao lado da caixa de ferramentas.',
    list: 'Todas as skills',
    search: 'Buscar por nome ou tarefa',
    topics: 'Assuntos',
    topic: { 'boring-code': 'Engenharia de software', 'git-workflow': 'Git' },
    empty: 'Nenhuma skill com esse termo.',
    count: (commands) => `${commands} comandos`,
    clear: 'Limpar busca',
    parts: 'Comandos',
    install: 'Instalar',
    client: 'Onde instalar',
    one: 'Instala só esta skill.',
    whole: (plugin) => `Instala o plugin ${plugin} inteiro.`,
    copy: 'Copiar comando',
    copied: 'Copiado!',
    failed: 'Não consegui copiar. Selecione o texto e copie à mão.',
    read: 'Ler o SKILL.md',
    kind: 'skill para agentes de código',
    problem: 'O problema',
    when: 'Quando usar',
    use: 'Use para',
    avoid: 'Não use para',
    examples: 'Exemplos',
    related: (topic) => `Mais de ${topic}`,
    ask: 'Você pede',
    staged: 'O agente lê',
    answer: 'Ele responde',
    source: 'O código das skills está aberto no',
    lost: { title: 'Página não encontrada', text: 'Não tem nada neste endereço. As skills estão todas na página inicial.', back: 'Ver as skills' },
  },
  en: {
    lang: 'en',
    path: '/en/',
    title: 'Skills for coding agents | whoisclebs',
    description: 'A skill is a text that a coding agent reads before it does a task. These are the ones I wrote.',
    art: 'O Curioso tries a piece in the blue cube next to the toolbox.',
    list: 'All skills',
    search: 'Search by name or task',
    topics: 'Topics',
    topic: { 'boring-code': 'Software engineering', 'git-workflow': 'Git' },
    empty: 'No skill matches that.',
    count: (commands) => `${commands} commands`,
    clear: 'Clear search',
    parts: 'Commands',
    install: 'Install',
    client: 'Where to install',
    one: 'Installs only this skill.',
    whole: (plugin) => `Installs the whole ${plugin} plugin.`,
    copy: 'Copy command',
    copied: 'Copied!',
    failed: "Couldn't copy. Select the text and copy it by hand.",
    read: 'Read SKILL.md',
    kind: 'skill for coding agents',
    problem: 'The problem',
    when: 'When to use it',
    use: 'Use it to',
    avoid: 'Do not use it to',
    examples: 'Examples',
    related: (topic) => `More in ${topic}`,
    ask: 'You ask',
    staged: 'The agent reads',
    answer: 'It answers',
    source: 'The source of every skill is open on',
    lost: { title: 'Page not found', text: 'There is nothing at this address. Every skill is on the home page.', back: 'See the skills' },
  },
};

const esc = (text) => String(text).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

const paths = {
  next: '<path d="m9 6 6 6-6 6"/>',
  search: '<path d="M3 10.5a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M16 16l5 5"/>',
  copy: '<path d="M11 8h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3ZM4 15a2 2 0 0 1-1-2V5q0-2 2-2h8a2 2 0 0 1 2 1"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  file: '<path d="M6 2.5h8l5 5V21.5H6ZM14 2.5v5h5M9 13h7M9 17h5"/>',
};
const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;

/** Saved theme, applied before the first paint. Its hash goes into the Content-Security-Policy. */
const themeScript = "try{if(localStorage.getItem('whoisclebs.theme')==='dark'){document.documentElement.dataset.theme='dark';document.querySelector('meta[name=theme-color]').content='#191824'}}catch{}";
const styles = read('style.css');
const script = read('app.js');
/** Short content hash in the file name, so the assets can be cached for a year. */
const stamp = (text) => createHash('sha256').update(text).digest('hex').slice(0, 10);
const cssFile = `/assets/style.${stamp(styles)}.css`;
const jsFile = `/assets/app.${stamp(script)}.js`;

/**
 * One page. `worker.js` fills the two `data-shell` slots; the links inside them are only for when it cannot reach
 * whoisclebs.com. `path` is the address inside the language, such as `draft-commit/`; empty on the list.
 */
function shell(t, { title, description, head = '', main, path = '' }) {
  const other = t === strings.pt ? ['en', 'English', `/en/${path}`] : ['pt-BR', 'Português', `/${path}`];
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#fff9ed">
<script>${themeScript}</script>
<link rel="preload" href="/fonts/figtree-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${cssFile}">
<link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/brand/icon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">
${head}<script src="${jsFile}" defer></script>
</head>
<body>
<div data-shell="top" data-pt="/${path}" data-en="/en/${path}"><!--shell--><p class="links"><a href="${t.path}">whoisclebs / skills</a><a href="${other[2]}" hreflang="${other[0]}" lang="${other[0]}">${other[1]}</a></p><!--/shell--></div>
<main id="conteudo" tabindex="-1">
${main}
</main>
<div data-shell="bottom"><!--shell--><p class="links"><a href="${MAIN}${t.path}">whoisclebs.com</a></p><!--/shell--></div>
</body>
</html>
`;
}

/** The three ways to install, with the buttons that switch between them. Without JavaScript, all three show. */
function installer(skill, t) {
  return `<div class="choices js" role="group" aria-label="${t.client}">${routes(skill).map((route, index) => `<button type="button" class="chip" data-client="${route.client}" aria-pressed="${index === 0}">${route.client}</button>`).join('')}</div>
${routes(skill).map((route, index) => `<div class="route" data-route="${route.client}"${index === 0 ? ' data-on' : ''}>
<p class="route__client">${route.client}</p>
<div class="command"><pre tabindex="0"><code>${esc(route.command).replace(/\S+/g, '<span>$&</span>')}</code></pre><button type="button" class="round js" data-copy aria-label="${t.copy}">${icon('copy')}${icon('check')}</button></div>
<p class="hint">${route.plugin ? t.whole(route.plugin) : t.one}</p>
</div>`).join('\n')}`;
}

/** A text that comes straight from SKILL.md is in English, whatever the page language is. */
const langOf = (copy, t) => (copy.original && t !== strings.en ? ' lang="en"' : '');

const topicOf = ({ plugin }, t) => t.topic[plugin] ?? plugin;
const topicId = (topic) => `topic-${topic.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}`;

/** What a plugin with parts installs: the main skill and the others, each with a link to its own instructions. */
function commands(skill, key) {
  const t = strings[key];
  return `<ul class="commands">${[skill, ...skill.parts].map(({ name, url, [key]: copy }) => `<li><strong>${name}</strong><p${langOf(copy, t)}>${esc(copy.command ?? copy.description)}</p><a href="${url}">${t.read}<span class="hidden">: ${name}</span></a></li>`).join('')}</ul>`;
}

/** One line of the list. The search also looks at what the skill is for, and shows the name of a part when it finds one. */
function row(skill, key, heading = 'h4') {
  const t = strings[key];
  const parts = skill.parts?.map((part) => `<span data-part="${esc(part[key].description)}" hidden>${part.name}</span>`).join('');
  return `<li class="row" id="${skill.name}" data-item="${esc((skill[key].use ?? []).join(' '))}">
<${heading}><a href="${t.path}${skill.name}/">${skill.name}</a></${heading}>
<p${langOf(skill[key], t)}>${esc(skill[key].description)}</p>${parts ? `
<p class="row__parts">${t.count(skill.parts.length + 1)}${parts}</p>` : ''}
${icon('next')}
</li>`;
}

function searchBox(skills, t) {
  if (skills.length < SEARCH_FROM) return '';
  return `
<label class="search js">${icon('search')}<input type="search" placeholder="${t.search}" aria-label="${t.search}" autocomplete="off"></label>`;
}

const toast = (t) => `<p class="toast" role="status" data-copied="${t.copied}" data-failed="${esc(t.failed)}"></p>`;

/** Canonical address, translation, sharing card and JSON-LD of a page. */
function metadata(t, { title, description, path = '', graph }) {
  const url = `${ORIGIN}${t.path}${path}`;
  return `<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="pt-BR" href="${ORIGIN}/${path}">
<link rel="alternate" hreflang="en" href="${ORIGIN}/en/${path}">
<link rel="alternate" hreflang="x-default" href="${ORIGIN}/${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="whoisclebs">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${t.lang.replace('-', '_')}">
<meta property="og:image" content="${ORIGIN}/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(graph).replaceAll('<', '\\u003c')}</script>
`;
}

const person = { '@type': 'Person', '@id': `${MAIN}/#person`, name: AUTHOR, url: `${MAIN}/` };

function home(key, skills) {
  const t = strings[key];
  const list = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: t.title,
    description: t.description,
    url: ORIGIN + t.path,
    inLanguage: t.lang,
    author: person,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: skills.map((skill, index) => ({ '@type': 'ListItem', position: index + 1, name: skill.name, description: skill[key].description, url: `${ORIGIN}${t.path}${skill.name}/` })),
    },
  };
  const head = metadata(t, { title: t.title, description: t.description, graph: list });
  const topics = [...Map.groupBy(skills, (skill) => topicOf(skill, t))].sort(([a], [b]) => a.localeCompare(b, t.lang));
  const main = `<section class="page intro">
<div><h1 class="dot">Skills</h1><p>${t.description}</p>${searchBox(skills, t)}</div>
<div class="print"><img src="/art/ferramentas.webp" width="768" height="512" alt="${esc(t.art)}" fetchpriority="high"></div>
</section>
<section class="page catalog" aria-labelledby="list-title">
<h2 id="list-title" class="hidden">${t.list}</h2>
${topics.length < TOPICS_FROM ? '' : `<nav class="topics" aria-label="${t.topics}">${topics.map(([topic, list]) => `<a href="#${topicId(topic)}">${esc(topic)} <span>${list.length}</span></a>`).join('')}</nav>
`}${skills.length < SEARCH_FROM ? '' : `<div class="empty" role="status"><p hidden>${t.empty} <button type="button" class="button" data-reset>${t.clear}</button></p></div>
`}${topics.map(([topic, list]) => `<section class="part" aria-labelledby="${topicId(topic)}" data-group>
<h3 id="${topicId(topic)}">${esc(topic)}</h3>
<ul class="rows">
${list.map((skill) => row(skill, key)).join('\n')}
</ul>
</section>`).join('\n')}
<p class="source">${t.source} <a href="https://github.com/${REPOSITORY}">GitHub</a>.</p>
</section>`;
  return shell(t, { title: t.title, description: t.description, head, main });
}

function examples(list, t) {
  const steps = (example) => [
    ['ask', example.ask && `<p>${esc(example.ask)}</p>`],
    ['staged', example.input && `<pre class="code" tabindex="0"><code>${esc(example.input).replace(/^\+.*$/gm, '<ins>$&</ins>').replace(/^-.*$/gm, '<del>$&</del>')}</code></pre>`],
    ['answer', example.output && `<pre class="code code--wrap"><code>${esc(example.output)}</code></pre>`],
  ].filter(([, html]) => html);
  return list.map((example) => `<article class="example">
<h3>${esc(example.title)}</h3>
<dl>${steps(example).map(([step, html]) => `<div><dt>${t[step]}</dt><dd>${html}</dd></div>`).join('')}</dl>
${example.note ? `<p>${esc(example.note)}</p>\n` : ''}</article>`).join('\n');
}

/** A skill on its own: what it does and how to install it, then the rest. Only the texts that exist show up. */
function skillPage(key, skill, skills) {
  const t = strings[key];
  const copy = skill[key];
  const path = `${skill.name}/`;
  const title = `${skill.name}: ${t.kind} | whoisclebs`;
  const topic = topicOf(skill, t);
  const related = skills.filter((other) => other !== skill && topicOf(other, t) === topic);
  const graph = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareSourceCode',
      name: skill.name,
      description: copy.description,
      url: `${ORIGIN}${t.path}${path}`,
      codeRepository: `https://github.com/${REPOSITORY}`,
      inLanguage: copy.original ? 'en' : t.lang,
      author: person,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [['Skills', ''], [skill.name, path]].map(([name, end], index) => ({ '@type': 'ListItem', position: index + 1, name, item: `${ORIGIN}${t.path}${end}` })),
    },
  ];
  const section = (id, heading, html) => `<section class="part" aria-labelledby="${id}">
<h2 id="${id}">${heading}</h2>
<div>${html}</div>
</section>`;
  const list = (heading, items) => (items ? `<div><h3>${heading}</h3><ul>${items.map((text) => `<li>${esc(text)}</li>`).join('')}</ul></div>` : '');
  const main = `<article class="page sheet">
<p class="trail"><a href="${t.path}">Skills</a><span aria-hidden="true">/</span><a href="${t.path}#${topicId(topic)}">${esc(topic)}</a></p>
<header>
<div><h1 class="dot">${skill.name}</h1>
<p class="sheet__lead"${langOf(copy, t)}>${esc(copy.description)}</p></div>
<section aria-labelledby="install">
<h2 id="install">${t.install}</h2>
${installer(skill, t)}${skill.parts ? '' : `
<a class="more" href="${skill.url}">${icon('file')}${t.read}</a>`}
</section>
</header>
${[
    copy.problem && section('problem', t.problem, copy.problem.map((text) => `<p>${esc(text)}</p>`).join('\n')),
    (copy.use || copy.avoid) && section('when', t.when, `<div class="when">${list(t.use, copy.use)}${list(t.avoid, copy.avoid)}</div>`),
    skill.parts && section('parts', t.parts, commands(skill, key)),
    copy.examples && section('examples', t.examples, examples(copy.examples, t)),
    related.length && section('related', t.related(topic), `<ul class="rows">\n${related.slice(0, 4).map((other) => row(other, key, 'h3')).join('\n')}\n</ul>`),
  ].filter(Boolean).join('\n')}
</article>
${toast(t)}`;
  return shell(t, { title, description: copy.description, head: metadata(t, { title, description: copy.description, path, graph }), main, path });
}

function notFound(key) {
  const t = strings[key];
  return shell(t, {
    title: `${t.lost.title} | whoisclebs`,
    description: t.lost.text,
    head: '<meta name="robots" content="noindex">\n',
    main: `<section class="page lost"><div><h1 class="dot">404</h1><h2>${t.lost.title}</h2><p>${t.lost.text}</p><a class="button button--gold" href="${t.path}">${t.lost.back}</a></div><img src="/art/caixa.svg" width="512" height="432" alt=""></section>`,
  });
}

function headers() {
  const hash = createHash('sha256').update(themeScript).digest('base64');
  const policy = `default-src 'none'; script-src 'self' 'sha256-${hash}'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
  return `/*
  Content-Security-Policy: ${policy}
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), geolocation=(), microphone=()

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

${DISCOVERY}/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=3600
`;
}

/** A `.tar.gz` of the files, at its root. No dates or owners, so the same files always give the same archive. */
export function pack(files) {
  const blocks = files.flatMap(({ path, content, executable }) => {
    const header = Buffer.alloc(512);
    // ustar holds 100 bytes of name and, for longer paths, 155 more of folder.
    const cut = Buffer.byteLength(path) > 100 ? path.indexOf('/', path.length - 101) : -1;
    const [folder, name] = cut < 0 ? ['', path] : [path.slice(0, cut), path.slice(cut + 1)];
    if (Buffer.byteLength(name) > 100 || Buffer.byteLength(folder) > 155) throw new Error(`${path} is too long for the archive`);
    const octal = (value, length) => `${value.toString(8).padStart(length - 1, '0')}\0`;
    for (const [offset, text] of [[0, name], [100, octal(executable ? 0o755 : 0o644, 8)], [108, octal(0, 8)], [116, octal(0, 8)], [124, octal(content.length, 12)], [136, octal(0, 12)], [148, ' '.repeat(8)], [156, '0'], [257, 'ustar\x0000'], [345, folder]]) header.write(text, offset);
    header.write(`${octal(header.reduce((sum, byte) => sum + byte, 0), 7)} `, 148);
    return [header, content, Buffer.alloc((512 - (content.length % 512)) % 512)];
  });
  return gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)]), { level: 9 });
}

/** What an agent downloads: SKILL.md when it is the only file, or an archive of the whole folder. */
export function artifact({ name, files }) {
  return files.length === 1
    ? { type: 'skill-md', url: `${DISCOVERY}/${name}/SKILL.md`, content: files[0].content }
    : { type: 'archive', url: `${DISCOVERY}/${name}.tar.gz`, content: pack(files) };
}

export function build(out = join(here, 'dist'), skills = findSkills(join(here, '../plugins'), JSON.parse(read('texts.json')))) {
  // The address of a skill is its name, so it cannot repeat or take the place of something else on the site.
  const taken = new Set(['en', 'assets', 'shell', ...readdirSync(join(here, 'public'))]);
  for (const { name } of skills) {
    if (taken.has(name)) throw new Error(`/${name}/ is already in use on the site`);
    taken.add(name);
  }
  rmSync(out, { recursive: true, force: true });
  const write = (file, text) => {
    mkdirSync(dirname(join(out, file)), { recursive: true });
    writeFileSync(join(out, file), text);
  };
  cpSync(join(here, 'public'), out, { recursive: true });
  write(cssFile, styles);
  write(jsFile, script);
  // A part is installed with its main skill, so it has no card or page. Agents still download each one.
  const shown = skills.filter((skill) => !skill.part);
  write('index.html', home('pt', shown));
  write('en/index.html', home('en', shown));
  // Name, when to use it, where to download it and the hash that proves the download is intact.
  const index = skills.map((skill) => {
    const { type, url, content } = artifact(skill);
    write(url, content);
    return { name: skill.name, type, description: skill.description, url, digest: `sha256:${createHash('sha256').update(content).digest('hex')}` };
  });
  write(`${DISCOVERY}/index.json`, `${JSON.stringify({ $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json', skills: index }, null, 2)}\n`);
  for (const skill of shown) {
    write(`${skill.name}/index.html`, skillPage('pt', skill, shown));
    write(`en/${skill.name}/index.html`, skillPage('en', skill, shown));
  }
  write('404.html', notFound('pt'));
  write('en/404.html', notFound('en'));
  write('_headers', headers());
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...shown.map((skill) => `${skill.name}/`)].flatMap((path) => [`/${path}`, `/en/${path}`]).map((path) => `<url><loc>${ORIGIN}${path}</loc></url>`).join('\n')}
</urlset>
`);
  write('llms.txt', `# whoisclebs skills

> ${strings.en.description}

${shown.map((skill) => `- [${skill.name}](${skill.url.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/')}): ${skill.en.description} Install: \`${routes(skill)[0].command}\`. Page: ${ORIGIN}/en/${skill.name}/`).join('\n')}
`);
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Built ${build(process.argv[2] && resolve(process.argv[2]))}`);
}
