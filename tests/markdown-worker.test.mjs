import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { wantsMarkdown } from '../src/index.js';

test('only an explicitly preferred Markdown representation is selected', () => {
  for (const accept of ['', '*/*', 'text/html', 'text/markdown;q=0', 'text/html, text/markdown;q=0.5']) {
    assert.equal(wantsMarkdown(accept), false, accept);
  }
  for (const accept of ['text/markdown', 'TEXT/MARKDOWN', 'text/markdown;q=0.9, text/html;q=0.5']) {
    assert.equal(wantsMarkdown(accept), true, accept);
  }
});

function fixture() {
  const calls = [];
  const env = { ASSETS: { async fetch(request) {
    const path = new URL(request.url).pathname;
    calls.push([path, request.method]);
    const headers = { 'Content-Signal': 'ai-train=no, search=yes, ai-input=yes' };
    const body = (value) => request.method === 'HEAD' ? null : value;
    if (path === '/articles') return new Response(null, { status: 307, headers: { Location: '/articles/' } });
    if (path === '/missing' || path === '/articles/missing/') return new Response(body('Not found'), { status: 404 });
    if (path === '/favicon.svg') return new Response(body('<svg/>'), { headers: { 'Content-Type': 'image/svg+xml' } });
    if (path === '/_markdown/index.md' || path === '/_markdown/articles/example/index.md') {
      return new Response(body('# Markdown'), { headers });
    }
    if (path.startsWith('/_markdown/')) return new Response(null, { status: 404 });
    return new Response(body('<h1>HTML</h1>'), { headers: { ...headers, 'Content-Type': 'text/html', Vary: 'Origin' } });
  } } };
  return { env, calls };
}

test('HTML remains the default, and Vary is merged', async () => {
  const { env, calls } = fixture();
  const result = await worker.fetch(new Request('https://example.com/'), env);
  assert.equal(await result.text(), '<h1>HTML</h1>');
  assert.equal(result.headers.get('Vary'), 'Origin, Accept');
  assert.equal(result.headers.get('Content-Type'), 'text/html; charset=utf-8');
  assert.equal(result.headers.get('Cache-Control'), null);
  assert.deepEqual(calls, [['/', 'GET']]);
});

test('Markdown is returned at the same URL with policy and representation headers', async () => {
  const { env, calls } = fixture();
  const result = await worker.fetch(new Request('https://example.com/articles/example/?source=test', { headers: { Accept: 'text/markdown' } }), env);
  assert.equal(await result.text(), '# Markdown');
  assert.equal(result.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.equal(result.headers.get('Vary'), 'Accept');
  assert.equal(result.headers.get('Cache-Control'), 'no-store');
  assert.equal(result.headers.get('Content-Signal'), 'ai-train=no, search=yes, ai-input=yes');
  assert.deepEqual(calls, [['/articles/example/', 'GET'], ['/_markdown/articles/example/index.md', 'GET']]);
});

test('HEAD, redirects, 404s, assets and missing representations preserve normal semantics', async () => {
  const { env } = fixture();
  const request = (path, method = 'GET') => new Request('https://example.com' + path, { method, headers: { Accept: 'text/markdown' } });
  const head = await worker.fetch(request('/', 'HEAD'), env);
  assert.equal(head.body, null);
  assert.equal(head.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.equal((await worker.fetch(request('/articles'), env)).status, 307);
  assert.equal((await worker.fetch(request('/articles/missing/'), env)).status, 404);
  assert.equal((await worker.fetch(request('/favicon.svg'), env)).headers.get('Content-Type'), 'image/svg+xml; charset=utf-8');
  assert.equal(await (await worker.fetch(request('/articles/fallback/'), env)).text(), '<h1>HTML</h1>');
});

test('Markdown fallback reuses HTML and does not apply Markdown headers', async () => {
  const { env, calls } = fixture();
  const result = await worker.fetch(new Request('https://example.com/articles/fallback/', {
    headers: { Accept: 'text/markdown' },
  }), env);
  assert.equal(await result.text(), '<h1>HTML</h1>');
  assert.equal(result.headers.get('Content-Type'), 'text/html; charset=utf-8');
  assert.equal(result.headers.get('Cache-Control'), null);
  assert.equal(result.headers.get('Vary'), 'Origin, Accept');
  assert.deepEqual(calls, [['/articles/fallback/', 'GET'], ['/_markdown/articles/fallback/index.md', 'GET']]);
});

test('UTF-8 is added only to supported media types without an existing charset', async () => {
  const cases = [
    ['text/plain', 'text/plain; charset=utf-8'],
    ['Text/CSS', 'Text/CSS; charset=utf-8'],
    ['text/markdown; variant=CommonMark', 'text/markdown; variant=CommonMark; charset=utf-8'],
    ['application/xml', 'application/xml; charset=utf-8'],
    ['image/svg+xml', 'image/svg+xml; charset=utf-8'],
    ['text/plain; CHARSET="utf-8"', 'text/plain; CHARSET="utf-8"'],
    ['text/plain; charset=iso-8859-1', 'text/plain; charset=iso-8859-1'],
    ['application/json', 'application/json'],
    ['application/wasm', 'application/wasm'],
    ['image/png', 'image/png'],
    ['application/pdf', 'application/pdf'],
    ['font/woff2', 'font/woff2'],
    [null, null],
  ];
  for (const [contentType, expected] of cases) {
    const headers = new Headers({ 'X-Test': 'preserved' });
    if (contentType !== null) headers.set('Content-Type', contentType);
    const bytes = new Uint8Array([0, 128, 255]);
    const original = new Response(bytes, { status: 206, statusText: 'Partial Content', headers });
    const env = { ASSETS: { async fetch() { return original; } } };
    const result = await worker.fetch(new Request('https://example.com/asset'), env);
    assert.equal(result.headers.get('Content-Type'), expected, contentType);
    assert.equal(result.headers.get('X-Test'), 'preserved');
    assert.equal(result.status, 206);
    assert.equal(result.statusText, 'Partial Content');
    assert.deepEqual(new Uint8Array(await result.arrayBuffer()), bytes);
  }
});

test('HTML HEAD and bodyless responses retain their status and headers', async () => {
  const { env } = fixture();
  const head = await worker.fetch(new Request('https://example.com/', { method: 'HEAD' }), env);
  assert.equal(head.body, null);
  assert.equal(head.headers.get('Content-Type'), 'text/html; charset=utf-8');
  const notModified = new Response(null, { status: 304, headers: { 'Content-Type': 'text/html', ETag: '"v1"' } });
  const result = await worker.fetch(new Request('https://example.com/'), { ASSETS: { async fetch() { return notModified; } } });
  assert.equal(result.status, 304);
  assert.equal(result.body, null);
  assert.equal(result.headers.get('ETag'), '"v1"');
  assert.equal(result.headers.get('Content-Type'), 'text/html; charset=utf-8');
});
