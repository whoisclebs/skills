/**
 * skills.whoisclebs.com is a microfrontend of whoisclebs.com. This repository owns the content of the pages; the header,
 * menu, contact dialog and footer belong to whoisclebs.com, which publishes them ready to use under `/shell/`. This
 * Worker puts them into each page on the way out, so a change there shows up here without a deploy.
 *
 * `/shell/<language>.json` is `{ css, js, top, bottom }`: two addresses, also under `/shell/`, and the HTML of each end
 * of the page, with `{pt-BR}` and `{en}` in place of the address of the page in each language.
 */
const MAIN = 'https://whoisclebs.com';

/** Fills a slot, which `site/build.js` writes as `<div data-shell="top" …><!--shell-->links<!--/shell--></div>`. */
const fill = (html, name, content) =>
  html.replace(new RegExp(`(<div data-shell="${name}"[^>]*>)<!--shell-->[\\s\\S]*?<!--/shell-->`), (_, open) => {
    const address = (key) => new RegExp(`data-${key}="([^"]*)"`).exec(open)?.[1] ?? '/';
    return open + content.replaceAll('{pt-BR}', () => address('pt')).replaceAll('{en}', () => address('en'));
  });

export function compose(html, shell) {
  const head = `<link rel="stylesheet" href="${shell.css}">\n<script src="${shell.js}" defer></script>\n</head>`;
  return fill(fill(html.replace('</head>', () => head), 'top', shell.top), 'bottom', shell.bottom);
}

async function getShell(env, language) {
  const response = await env.SHELL.fetch(`${MAIN}/shell/${language}.json`, { signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error(`/shell/${language}.json answered ${response.status}`);
  const shell = await response.json();
  for (const key of ['css', 'js', 'top', 'bottom']) if (typeof shell[key] !== 'string') throw new Error(`the shell has no ${key}`);
  return shell;
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    // The files of the shell, served from this domain: no extra connection and no exception in the security policy.
    if (pathname.startsWith('/shell/')) return env.SHELL.fetch(`${MAIN}${pathname}`, { method: request.method });

    // A page can change without its file changing, so the browser cannot revalidate it by the file.
    const plain = new Request(request);
    plain.headers.delete('if-none-match');
    plain.headers.delete('if-modified-since');
    const page = await env.ASSETS.fetch(plain);
    if (!page.headers.get('content-type')?.startsWith('text/html')) return page;

    const headers = new Headers(page.headers);
    for (const name of ['etag', 'last-modified', 'content-length']) headers.delete(name);
    let html = await page.text();
    try {
      html = compose(html, await getShell(env, pathname.startsWith('/en/') ? 'en' : 'pt-BR'));
    } catch (error) {
      // The page still works: each slot has plain links of its own.
      console.error(error);
    }
    return new Response(request.method === 'HEAD' ? null : html, { status: page.status, headers });
  },
};
