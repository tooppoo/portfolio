// Only an explicit Markdown media range opts into Markdown.
export function wantsMarkdown(accept = '') {
  const ranges = accept.split(',').map((range) => {
    const [type, ...params] = range.trim().toLowerCase().split(';');
    const q = params.find((param) => param.trim().startsWith('q='));
    const quality = q === undefined ? 1 : Number(q.trim().slice(2));
    return [type.trim(), Number.isFinite(quality) && quality >= 0 && quality <= 1 ? quality : 0];
  });
  const quality = (types) => {
    for (const type of types) {
      const values = ranges.filter(([name]) => name === type).map(([, q]) => q);
      if (values.length) return Math.max(...values);
    }
    return 0;
  };
  const markdown = quality(['text/markdown']);
  return markdown > 0 && markdown >= quality(['text/html', 'text/*', '*/*']);
}

function withVary(response, markdown = false) {
  const headers = new Headers(response.headers);
  const vary = (headers.get('Vary') || '').split(',').map((value) => value.trim());
  if (!vary.some((value) => value === '*' || value.toLowerCase() === 'accept')) {
    headers.append('Vary', 'Accept');
  }
  if (markdown) {
    headers.set('Content-Type', 'text/markdown; charset=utf-8');
    // Do not let shared caches reuse a Markdown representation as HTML.
    headers.set('Cache-Control', 'no-store');
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function markdownPath(pathname) {
  if (pathname.endsWith('.html')) {
    return '/_markdown' + pathname.replace(/\.html$/, '.md');
  }
  return '/_markdown' + pathname.replace(/\/$/, '') + '/index.md';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const page = url.pathname === '/' || url.pathname === '/index.html' ||
      url.pathname === '/articles' || url.pathname === '/articles.html' ||
      url.pathname.startsWith('/articles/');
    if (!page || !['GET', 'HEAD'].includes(request.method)) {
      return env.ASSETS.fetch(request);
    }

    if (!wantsMarkdown(request.headers.get('Accept') || '')) {
      return withVary(await env.ASSETS.fetch(request));
    }

    // Check the original URL first, preserving asset routing, redirects and 404s.
    // Conditional and range headers for one representation must not select another.
    const assetHeaders = new Headers(request.headers);
    for (const name of ['If-Match', 'If-None-Match', 'If-Modified-Since',
      'If-Unmodified-Since', 'If-Range', 'Range']) assetHeaders.delete(name);
    assetHeaders.set('Accept', 'text/html');
    const html = await env.ASSETS.fetch(new Request(request, {
      headers: assetHeaders,
      redirect: 'manual',
    }));
    if (html.status !== 200 || !html.headers.get('Content-Type')?.toLowerCase().startsWith('text/html')) {
      return withVary(html);
    }

    url.pathname = markdownPath(url.pathname);
    url.search = '';
    assetHeaders.set('Accept', 'text/markdown');
    const markdown = await env.ASSETS.fetch(new Request(url, {
      method: request.method,
      headers: assetHeaders,
      redirect: 'manual',
    }));
    if (markdown.status !== 200) {
      await markdown.body?.cancel();
      return withVary(html);
    }
    await html.body?.cancel();
    return withVary(markdown, true);
  },
};
