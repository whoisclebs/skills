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

/** Every skill in a `plugins` folder, sorted by plugin and name. `scripts/catalog.js` validates these files. */
export function findSkills(plugins, texts = {}) {
  return readdirSync(plugins).sort().flatMap((plugin) =>
    readdirSync(join(plugins, plugin, 'skills')).sort().map((folder) => {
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
    }),
  );
}

/** The three ways to install a skill. The plugin routes install the whole plugin, not only this skill. */
export function routes({ name, plugin }) {
  return [
    { client: 'Skills CLI', command: `npx skills add ${REPOSITORY} --skill ${name}` },
    { client: 'Claude Code', plugin, command: `claude plugin marketplace add ${REPOSITORY}\nclaude plugin install ${plugin}@${MARKETPLACE}` },
    { client: 'Codex', plugin, command: `codex plugin marketplace add ${REPOSITORY}\ncodex plugin add ${plugin}@${MARKETPLACE}` },
  ];
}

const strings = {
  pt: {
    lang: 'pt-BR',
    path: '/',
    title: 'Skills para agentes de código | whoisclebs',
    description: 'Instruções que escrevi para agentes de código. Escolha uma skill para ver o que ela faz e como instalar.',
    art: 'O Curioso testa um encaixe no cubo azul ao lado da caixa de ferramentas.',
    list: 'Todas as skills',
    search: 'Buscar skill',
    filter: 'Filtrar por plugin',
    all: 'Tudo',
    empty: 'Nenhuma skill com esse termo.',
    clear: 'Limpar busca',
    install: 'Instalação',
    client: 'Onde instalar',
    one: 'Instala só esta skill.',
    whole: (plugin) => `Instala o plugin ${plugin} completo.`,
    copy: 'Copiar comando',
    copied: 'Copiado!',
    failed: 'Não consegui copiar. Selecione o texto e copie à mão.',
    read: 'Ler o SKILL.md',
    page: 'Ver problema e exemplos',
    pagePlain: 'Abrir a página da skill',
    kind: 'skill para agentes de código',
    problem: 'O problema',
    examples: 'Exemplos',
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
    description: 'Instructions I wrote for coding agents. Pick a skill to see what it does and how to install it.',
    art: 'O Curioso tries a piece in the blue cube next to the toolbox.',
    list: 'All skills',
    search: 'Search skills',
    filter: 'Filter by plugin',
    all: 'All',
    empty: 'No skill matches that.',
    clear: 'Clear search',
    install: 'Install',
    client: 'Where to install',
    one: 'Installs only this skill.',
    whole: (plugin) => `Installs the whole ${plugin} plugin.`,
    copy: 'Copy command',
    copied: 'Copied!',
    failed: "Couldn't copy. Select the text and copy it by hand.",
    read: 'Read SKILL.md',
    page: 'See the problem and examples',
    pagePlain: 'Open the skill page',
    kind: 'skill for coding agents',
    problem: 'The problem',
    examples: 'Examples',
    ask: 'You ask',
    staged: 'The agent reads',
    answer: 'It answers',
    source: 'The source of every skill is open on',
    lost: { title: 'Page not found', text: 'There is nothing at this address. Every skill is on the home page.', back: 'See the skills' },
  },
};

const esc = (text) => String(text).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

const paths = {
  down: '<path d="m6 9 6 6 6-6"/>',
  search: '<path d="M3 10.5a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M16 16l5 5"/>',
  copy: '<path d="M11 8h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3ZM4 15a2 2 0 0 1-1-2V5q0-2 2-2h8a2 2 0 0 1 2 1"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  branch: '<path d="M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0M6 3v12c1-4 12 0 12-6"/>',
  terminal: '<path d="m4 6 6 6-6 6m8 0h8"/>',
  book: '<path d="M12 6.2C9 4 6.5 4 2 4.7V19c4-1 7-.8 10 1.1C15 18.2 18 18 22 19V4.7c-4.5-.7-7-.7-10 1.5V20"/>',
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
<div class="command"><pre tabindex="0"><code>${esc(route.command)}</code></pre><button type="button" class="round js" data-copy aria-label="${t.copy}">${icon('copy')}${icon('check')}</button></div>
<p class="hint">${route.plugin ? t.whole(route.plugin) : t.one}</p>
</div>`).join('\n')}`;
}

function skillCard(skill, t, copy) {
  // A description that comes straight from SKILL.md is in English, whatever the page language is.
  const lang = copy.original && t !== strings.en ? ' lang="en"' : '';
  return `<li data-item data-topic="${esc(skill.plugin)}">
<details class="skill" id="${skill.name}">
<summary><span class="skill__icon">${icon(skill.plugin === 'git-workflow' ? 'branch' : 'terminal')}</span><h3>${skill.name}</h3><span class="skill__line"${lang}>${esc(copy.description)}</span><span class="skill__caret">${icon('down')}</span></summary>
<div class="skill__body">
${copy.details ? `<p>${esc(copy.details)}</p>\n` : ''}<p class="plugin">plugin ${skill.plugin}</p>
<h4>${t.install}</h4>
${installer(skill, t)}
<a class="more" href="${t.path}${skill.name}/">${icon('book')}${copy.problem || copy.examples ? t.page : t.pagePlain}<span class="hidden">: ${skill.name}</span></a>
<a class="more" href="${skill.url}">${icon('file')}${t.read}<span class="hidden">: ${skill.name}</span></a>
</div>
</details>
</li>`;
}

function searchBar(skills, t) {
  if (skills.length < SEARCH_FROM) return '';
  const topics = [...new Set(skills.map((skill) => skill.plugin))];
  const chips = topics.length > 1 ? `
<div class="topics" role="group" aria-label="${t.filter}">${['', ...topics].map((topic) => `<button type="button" class="chip" data-topic-filter="${esc(topic)}" aria-pressed="${!topic}">${esc(topic || t.all)}</button>`).join('')}</div>` : '';
  return `<div class="filter js">
<label class="search">${icon('search')}<input type="search" placeholder="${t.search}" aria-label="${t.search}" autocomplete="off"></label>${chips}
</div>
<div class="empty" role="status"><p hidden>${t.empty} <button type="button" class="button" data-reset>${t.clear}</button></p></div>
`;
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
  const main = `<section class="page intro">
<div><h1 class="dot">Skills</h1><p>${t.description}</p></div>
<div class="print"><img src="/art/ferramentas.webp" width="768" height="512" alt="${esc(t.art)}" fetchpriority="high"></div>
</section>
<section class="page catalog" aria-labelledby="list-title">
<h2 id="list-title" class="hidden">${t.list}</h2>
${searchBar(skills, t)}<ul class="skills">
${skills.map((skill) => skillCard(skill, t, skill[key])).join('\n')}
</ul>
<p class="source">${t.source} <a href="https://github.com/${REPOSITORY}">GitHub</a>.</p>
</section>
${toast(t)}`;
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

/** A skill on its own: the problem, examples and how to install it. Only the texts that exist show up. */
function skillPage(key, skill) {
  const t = strings[key];
  const copy = skill[key];
  const path = `${skill.name}/`;
  const title = `${skill.name}: ${t.kind} | whoisclebs`;
  const lang = copy.original && t !== strings.en ? ' lang="en"' : '';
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
  const main = `<article class="page sheet">
<header>
<a class="back" href="${t.path}">${t.list}</a>
<h1 class="dot">${skill.name}</h1>
<p class="sheet__lead"${lang}>${esc(copy.description)}</p>
<p class="plugin">plugin ${skill.plugin}</p>
</header>
${[
    copy.problem && section('problem', t.problem, copy.problem.map((text) => `<p>${esc(text)}</p>`).join('\n')),
    copy.examples && section('examples', t.examples, examples(copy.examples, t)),
    section('install', t.install, `${installer(skill, t)}
<a class="more" href="${skill.url}">${icon('file')}${t.read}</a>`),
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
  write('index.html', home('pt', skills));
  write('en/index.html', home('en', skills));
  // Name, when to use it, where to download it and the hash that proves the download is intact.
  const index = skills.map((skill) => {
    const { type, url, content } = artifact(skill);
    write(url, content);
    return { name: skill.name, type, description: skill.description, url, digest: `sha256:${createHash('sha256').update(content).digest('hex')}` };
  });
  write(`${DISCOVERY}/index.json`, `${JSON.stringify({ $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json', skills: index }, null, 2)}\n`);
  for (const skill of skills) {
    write(`${skill.name}/index.html`, skillPage('pt', skill));
    write(`en/${skill.name}/index.html`, skillPage('en', skill));
  }
  write('404.html', notFound('pt'));
  write('en/404.html', notFound('en'));
  write('_headers', headers());
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...skills.map((skill) => `${skill.name}/`)].flatMap((path) => [`/${path}`, `/en/${path}`]).map((path) => `<url><loc>${ORIGIN}${path}</loc></url>`).join('\n')}
</urlset>
`);
  write('llms.txt', `# whoisclebs skills

> ${strings.en.description}

${skills.map((skill) => `- [${skill.name}](${skill.url.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/')}): ${skill.en.description} Install: \`${routes(skill)[0].command}\`. Page: ${ORIGIN}/en/${skill.name}/`).join('\n')}
`);
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Built ${build(process.argv[2] && resolve(process.argv[2]))}`);
}
