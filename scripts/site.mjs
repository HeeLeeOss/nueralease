// Builds the static site from the specification and the registry.
//   node scripts/site.mjs          writes the site to _site/
// How the site is put together is described in site/README.md.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { channelFiles } from './channels.mjs';
import { checkRegistry, EXPLANATION_LAYOUT } from './registry.mjs';
import { declarationPage, homePage, specPage } from '../site/templates.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

/** One registry folder as the templates use it. The folder must already have passed the registry check. */
function readEntry(dir, folder) {
  const read = (name) => readFileSync(join(dir, folder, name), 'utf8');
  const [, header, text] = EXPLANATION_LAYOUT.exec(read('independent-explanation.md'));
  const field = (name) => new RegExp(`^${name}:(.*)$`, 'm').exec(header)?.[1].trim();
  return {
    folder,
    declaration: JSON.parse(read('declaration.json')),
    independent: { author: field('author'), language: field('language'), text: text.trim() },
    verdict: JSON.parse(read('verdict.json')),
  };
}

/** Every declaration in the registry, by format name. Throws if any fails the registry check. */
export function readRegistry(dir = join(ROOT, 'registry', 'declarations')) {
  const results = checkRegistry(dir);
  const bad = results.filter((r) => r.problems.length);
  if (bad.length) {
    throw new Error('the site is not built from a registry that fails its check:\n'
      + bad.map((r) => `  ${r.folder}: ${r.problems.join('; ')}`).join('\n'));
  }
  const key = (e) => `${e.declaration.format.name}\n${e.folder}`;
  return results.map((r) => readEntry(dir, r.folder)).sort((a, b) => (key(a) < key(b) ? -1 : 1));
}

/** Writes the whole site, pages and reading channels, under `out` and returns the paths of its pages. */
export function buildSite(out, entries = readRegistry()) {
  const spec = readFileSync(join(ROOT, 'spec', 'README.md'), 'utf8');
  const pages = {
    'index.html': homePage(entries),
    'spec/index.html': specPage(spec),
  };
  for (const e of entries) pages[`declarations/${e.folder}/index.html`] = declarationPage(e, entries);
  const schemaDir = join(ROOT, 'spec', 'schemas');
  const schemas = readdirSync(schemaDir).filter((f) => f.endsWith('.json')).sort()
    .map((f) => readFileSync(join(schemaDir, f), 'utf8'));
  for (const [path, content] of Object.entries({ ...pages, ...channelFiles(entries, spec, schemas) })) {
    mkdirSync(dirname(join(out, path)), { recursive: true });
    writeFileSync(join(out, path), content);
  }
  copyFileSync(join(ROOT, 'site', 'style.css'), join(out, 'style.css'));
  return Object.keys(pages);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = join(ROOT, '_site');
  const entries = readRegistry();
  rmSync(out, { recursive: true, force: true });
  const pages = buildSite(out, entries);
  console.log(pages.join('\n'));
  console.log(`\nsite: ${pages.length} page(s) and their reading channels written to _site/`);
}
