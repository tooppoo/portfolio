import { readdir, readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import domino from '@mixmark-io/domino';
import TurndownService from 'turndown';
import gfmPlugin from 'turndown-plugin-gfm';

const converter = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
});
converter.use(gfmPlugin.gfm);

// Convert the rendered public page, never the MDX source or its frontmatter.
export function htmlToMarkdown(html) {
  const document = domino.createDocument(html);
  const main = document.querySelector('main');
  if (!main) return null;

  for (const element of main.querySelectorAll(
    'script, style, svg, template, nav, footer, button, input, select, textarea, [hidden], [aria-hidden="true"]',
  )) {
    element.parentNode?.removeChild(element);
  }
  const heading = main.querySelector('h1') || !document.title
    ? ''
    : converter.turndown('<h1>' + document.querySelector('title').innerHTML + '</h1>') + '\n\n';
  const content = converter.turndown(main.innerHTML).trim();
  return content ? heading + content + '\n' : null;
}

async function* htmlFiles(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory() && entry.name !== '_markdown') {
      yield* htmlFiles(path);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      yield path;
    }
  }
}

export async function generateMarkdown(directory) {
  const output = join(directory, '_markdown');
  await rm(output, { recursive: true, force: true });
  let count = 0;
  for await (const path of htmlFiles(directory)) {
    const route = relative(directory, path);
    // Only the page routes handled by the negotiation Worker.
    if (route !== 'index.html' && route !== 'articles.html' &&
        !route.startsWith('articles/')) continue;
    const markdown = htmlToMarkdown(await readFile(path, 'utf8'));
    if (!markdown) throw new Error('Missing page content: ' + route);
    const target = join(output, route.replace(/\.html$/, '.md'));
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, markdown, 'utf8');
    count++;
  }
  if (!count) throw new Error('No Markdown pages generated');
  return count;
}

export default function markdownAssets() {
  return {
    name: 'markdown-assets',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const count = await generateMarkdown(fileURLToPath(dir));
        logger.info('Generated ' + count + ' Markdown pages');
      },
    },
  };
}
