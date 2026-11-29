import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { htmlToMarkdown, generateMarkdown } from '../scripts/markdown-assets.mjs';

test('rendered main content preserves Japanese text, links, code and tables without layout', () => {
  const markdown = htmlToMarkdown('<html><head><title>テスト</title></head><body><header>外側</header><main><h2>記事</h2><p>日本語 <a href="/articles/">一覧</a></p><pre><code>const x = 1;</code></pre><table><thead><tr><th>A</th></tr></thead><tbody><tr><td>B</td></tr></tbody></table><script>秘密ではないが不要</script><nav>メニュー</nav><footer>フッター</footer></main></body></html>');
  assert.match(markdown, /^# テスト/);
  assert.match(markdown, /## 記事/);
  assert.match(markdown, /\[一覧\]\(\/articles\/\)/);
  assert.match(markdown, /const x = 1;/);
  assert.match(markdown, /\| A \|/);
  assert.doesNotMatch(markdown, /外側|秘密ではないが不要|メニュー|フッター/);
});

test('build generates only rendered page representations and clears stale files', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-markdown-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(join(directory, 'articles', 'example'), { recursive: true });
  await mkdir(join(directory, '_markdown'), { recursive: true });
  await writeFile(join(directory, '_markdown', 'stale.md'), 'old');
  await writeFile(join(directory, 'index.html'), '<main><h1>Home</h1></main>');
  await writeFile(join(directory, 'articles', 'example', 'index.html'), '<main><h1>Article</h1></main>');
  await writeFile(join(directory, 'unrelated.html'), '<main><h1>Other</h1></main>');
  assert.equal(await generateMarkdown(directory), 2);
  assert.equal(await readFile(join(directory, '_markdown', 'articles', 'example', 'index.md'), 'utf8'), '# Article\n');
  await assert.rejects(access(join(directory, '_markdown', 'stale.md')));
  await assert.rejects(access(join(directory, '_markdown', 'unrelated.md')));
});
