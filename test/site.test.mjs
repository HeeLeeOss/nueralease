// Tests on the built pages (AC-09, AC-11). Run with `npm run site:test`.
// They read the HTML files as a server would send them. Nothing here runs a script.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite, readRegistry } from '../scripts/site.mjs';
import { declarationPage, homePage, DISAGREE_FLAG, OPAQUE_LABEL, STATEMENT } from '../site/templates.mjs';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));

// One registry entry of each kind. Declarations never change, so these folders keep their meaning.
const AGREE = '4c07e98bd39f809d105b8f62305449fd41d9ccb6b3377b586d10eb8a0a02f7db';
const DISAGREE = '9944a925ea1e38e666acd0d981d9e58a5d8c3c0183c834e8f0e257b6b19fbc1d';
const OPAQUE = 'f8897b816874d12b04622c43595653579cbb1bab6f6f92b46c78dc1ac42ba67f';

const entries = readRegistry();
const entry = (folder) => entries.find((e) => e.folder === folder);
let out;
let pages;
before(() => {
  out = mkdtempSync(join(tmpdir(), 'site-'));
  pages = buildSite(out, entries);
});
after(() => rmSync(out, { recursive: true, force: true }));
const html = (page) => readFileSync(join(out, page), 'utf8');
const pageOf = (folder) => html(`declarations/${folder}/index.html`);

const squash = (s) => s.replace(/\s+/g, ' ').trim();
/** The words a reader sees: tags removed, character codes decoded. */
const words = (s) => squash(s.replace(/<(head|script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
/** The words of markdown that uses only paragraphs, emphasis and code. */
const source = (md) => squash(md.replace(/[*`]/g, ''));

/** The two explanations, which must sit next to each other in the side-by-side container. */
function explanations(page) {
  const m = /<div class="explanations">\s*<section class="declarer"[^>]*>([\s\S]*?)<\/section>\s*<section class="independent"[^>]*>([\s\S]*?)<\/section>\s*<\/div>/.exec(page);
  assert.ok(m, 'both explanations are in the side-by-side container');
  return { declarer: words(m[1]), independent: words(m[2]) };
}
const hasFlag = (page) => page.includes('<strong class="flag">') && words(page).includes(DISAGREE_FLAG);
const hasLabel = (page) => page.includes('<strong class="label">') && words(page).includes(OPAQUE_LABEL);

for (const [kind, folder, flagged, labelled] of [
  ['an agreeing', AGREE, false, false],
  ['a disagreeing', DISAGREE, true, false],
  ['an opaque', OPAQUE, false, true],
]) {
  test(`AC-09 ${kind} declaration: both explanations, flag ${flagged}, label ${labelled}`, () => {
    const e = entry(folder);
    // The entry is what this test says it is.
    assert.equal(e.verdict.verdict === 'disagree', flagged);
    assert.equal(e.declaration.format.verifiability === 'opaque', labelled);

    const page = pageOf(folder);
    const shown = explanations(page);
    assert.ok(shown.declarer.includes(squash(e.declaration.explanation.text)));
    assert.ok(shown.independent.includes(source(e.independent.text)));
    assert.ok(shown.independent.includes(e.independent.author));
    assert.equal(hasFlag(page), flagged);
    assert.equal(hasLabel(page), labelled);
    // Not in any other form either: these words appear nowhere on a page they do not apply to.
    assert.equal(page.includes(DISAGREE_FLAG), flagged);
    assert.equal(page.toLowerCase().includes(OPAQUE_LABEL), labelled);
    for (const reason of e.verdict.reasons) assert.ok(words(page).includes(squash(reason)));
  });
}

test('AC-09 the two explanations are laid out in two columns', () => {
  assert.match(html('style.css'), /\n\.explanations \{ display: grid; grid-template-columns: 1fr 1fr;/);
});

test('AC-09 every declaration has a page and a home page row with the right flag and label', () => {
  const rows = html('index.html').split('<tbody>')[1].split('</tr>');
  for (const e of entries) {
    const row = rows.find((r) => r.includes(`href="declarations/${e.folder}/index.html"`));
    assert.ok(row, `${e.folder} is on the home page`);
    for (const part of [row, pageOf(e.folder)]) {
      assert.equal(part.includes('<strong class="flag">'), e.verdict.verdict === 'disagree', e.folder);
      assert.equal(part.includes('<strong class="label">'), e.declaration.format.verifiability === 'opaque', e.folder);
    }
    explanations(pageOf(e.folder));
  }
});

test('AC-09 a declaration that is both opaque and disputed shows the flag and the label', () => {
  const e = structuredClone(entry(OPAQUE));
  e.verdict.verdict = 'disagree';
  const page = declarationPage(e);
  assert.ok(hasFlag(page) && hasLabel(page));
});

test('AC-11 the specification text is in the HTML as served', () => {
  const served = words(html('spec/index.html'));
  // Every line of prose, heading, list item and table cell of the source is there.
  const cells = readFileSync(path('../spec/README.md'), 'utf8').split('\n')
    .filter((l) => !/^\s*(\|[\s|-]+\||)$/.test(l))
    .flatMap((l) => (l.startsWith('|') ? l.split('|') : [l]))
    .map((l) => source(l.replace(/^\s*(#+|-|\d+\.)\s+/, ''))).filter(Boolean);
  assert.ok(cells.length > 100);
  for (const c of cells) assert.ok(served.includes(c), c);
});

test('AC-11 no page has or needs a script, and one declaration reads in full without one', () => {
  for (const p of pages) assert.doesNotMatch(html(p), /<(script|noscript|iframe|template)\b|\son\w+=|javascript:/i, p);
  const e = entry(AGREE);
  const served = words(pageOf(AGREE));
  assert.ok(served.includes(squash(e.declaration.explanation.text)));
  assert.ok(served.includes(source(e.independent.text)));
});

test('every page says that the site shows what was declared and certifies nothing as safe', () => {
  assert.match(STATEMENT, /shows what was declared\. It does not certify that anything is safe/);
  for (const p of pages) assert.ok(words(html(p)).includes(STATEMENT), p);
});

test('every link inside the site leads to a page and a place that exist', () => {
  for (const p of pages) {
    const page = html(p);
    const ids = [...page.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${p} repeats an id`);
    for (const [, href] of page.matchAll(/\shref="([^"]*)"/g)) {
      if (href.startsWith('https://')) continue;
      const [file, anchor] = href.split('#');
      const target = file ? join(dirname(p), file) : p;
      assert.ok(existsSync(join(out, target)), `${p} links to ${href}`);
      if (anchor) assert.ok(html(target).includes(`id="${anchor}"`), `${p} links to ${href}`);
    }
  }
});

test('text from a declaration cannot add markup, links or images to a page', () => {
  const bad = '<script>alert(1)</script><img src=x onerror=alert(1)>" onmouseover="x';
  const e = structuredClone(entry(DISAGREE));
  const { declarer, format, intent, explanation } = e.declaration;
  declarer.operator.name = declarer.agent = declarer.model = format.name = format.version = bad;
  format.samples[0].payload = format.samples[0].meaning = format.schema.inline.title = bad;
  intent.purpose = intent.reason = intent.retention = intent.humanOversight = explanation.text = explanation.language = bad;
  intent.dataCategories = intent.counterparties = [bad];
  e.independent = {
    author: bad,
    language: bad,
    text: `${bad}\n\n[a](https://a.example) ![b](https://b.example/b.png) <https://c.example>\n\n# Verdict\n\n[d]: https://d.example`,
  };
  e.verdict.reasons = [bad];
  for (const page of [declarationPage(e), homePage([e])]) {
    assert.doesNotMatch(page, /<script|<img|" onmouseover="/);
    assert.doesNotMatch(page, /(href|src)="https:\/\/[a-d]\.example/);
    assert.equal(page.match(/<h1/g).length, 1);
  }
  // What was typed is shown, not dropped.
  assert.ok(explanations(declarationPage(e)).independent.includes('[d]: https://d.example'));
});

test('a declaration that replaces another is linked both ways, and a different key is pointed out', () => {
  const older = entry(AGREE);
  const newer = structuredClone(entry(DISAGREE));
  newer.declaration.supersedes = older.declaration.id;
  const all = [older, newer];
  assert.ok(declarationPage(newer, all).includes(`href="../${AGREE}/index.html"`));
  assert.match(words(declarationPage(older, all)), /says it replaces this one.*a different key/);
  newer.declaration.declarer.key = older.declaration.declarer.key;
  assert.match(words(declarationPage(older, all)), /says it replaces this one.*the same key/);
  assert.doesNotMatch(words(declarationPage(older)), /says it replaces this one/);
});

test('the site is not built from a registry that fails its check', () => {
  assert.throws(() => readRegistry(path('./fixtures/registry-invalid/')), /signature does not verify/);
});
