// Tests for the registry check (AC-07, AC-08). Run with `npm run registry:test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkRegistry } from '../scripts/registry.mjs';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const CLI = path('../scripts/registry-check.mjs');
const VALID = path('./fixtures/registry-valid/');
const INVALID = path('./fixtures/registry-invalid/');
const [HEX] = readdirSync(VALID);
const run = (dir) => spawnSync(process.execPath, [CLI, dir], { encoding: 'utf8' });

/** Problems found after `change` is applied to a scratch copy of the valid fixture. */
function problemsAfter(change) {
  const root = mkdtempSync(join(tmpdir(), 'registry-'));
  try {
    cpSync(VALID, root, { recursive: true });
    const dir = join(root, HEX);
    const file = (name) => join(dir, name);
    change({
      root,
      dir,
      file,
      edit: (name, fn) => writeFileSync(file(name), fn(readFileSync(file(name), 'utf8'))),
      json: (name, fn) => {
        const value = JSON.parse(readFileSync(file(name), 'utf8'));
        fn(value);
        writeFileSync(file(name), JSON.stringify(value));
      },
    });
    return checkRegistry(root).flatMap((r) => r.problems).join('\n');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const setAuthor = (name, author) => (t) =>
  name === 'verdict.json'
    ? t.json(name, (v) => { v.author = author; })
    : t.edit(name, (s) => s.replace(/^author:.*$/m, () => `author: ${author}`));

test('AC-07 the valid fixture passes the check', () => {
  const r = run(VALID);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /1 declaration\(s\), 0 failed/);
});

test('AC-07 the invalid fixture is rejected by the same check', () => {
  const r = run(INVALID);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /id is not the hash of its content/);
  assert.match(r.stdout, /signature does not verify/);
});

test('an empty registry passes, and a registry folder that does not exist does not', () => {
  const root = mkdtempSync(join(tmpdir(), 'registry-'));
  try {
    writeFileSync(join(root, '.gitkeep'), '');
    assert.equal(run(root).status, 0);
    assert.notEqual(run(join(root, 'absent')).status, 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('AC-07 a declaration that breaks a rule is rejected', () => {
  const cases = [
    [(t) => t.json('declaration.json', (d) => { delete d.signature; }), /does not match the declaration schema[\s\S]*signature does not verify/],
    [(t) => t.json('declaration.json', (d) => { delete d.format.samples; }), /does not match the declaration schema/],
    [(t) => t.json('declaration.json', (d) => { d.declarer.key.publicKey = 'A'.repeat(43); }), /signature does not verify/],
    [(t) => t.json('declaration.json', (d) => { d.id = `nl:decl:sha256:${'0'.repeat(64)}`; }), /id is not the hash/],
    [(t) => t.edit('declaration.json', () => '{'), /declaration\.json is not valid JSON/],
    [(t) => t.edit('declaration.json', () => 'null'), /does not match the declaration schema/],
    [(t) => t.edit('declaration.json', (s) => s.replace('"intent": {', '"intent": { "retention": "Forever.",')), /repeats a field name: retention/],
    [(t) => renameSync(t.dir, join(t.root, 'f'.repeat(64))), /folder name must be the hex part of the id/],
    [(t) => writeFileSync(t.file('notes.txt'), 'x'), /unexpected file notes\.txt/],
    [(t) => writeFileSync(join(t.root, 'stray.json'), '{}'), /is not a folder/],
  ];
  for (const [change, expected] of cases) assert.match(problemsAfter(change), expected);
});

test('a file that is a link is rejected', { skip: process.platform === 'win32' }, () => {
  const problems = problemsAfter((t) => {
    rmSync(t.file('verdict.json'));
    symlinkSync(join(VALID, HEX, 'verdict.json'), t.file('verdict.json'));
  });
  assert.match(problems, /verdict\.json is not an ordinary file/);
});

test('AC-08 a missing declaration, explanation or verdict fails', () => {
  for (const name of ['declaration.json', 'independent-explanation.md', 'verdict.json']) {
    assert.match(problemsAfter((t) => rmSync(t.file(name))), new RegExp(`${name} is missing`));
  }
});

test('AC-08 an explanation or verdict that names the declarer as its author fails', () => {
  const { declarer } = JSON.parse(readFileSync(join(VALID, HEX, 'declaration.json'), 'utf8'));
  const authors = [
    declarer.agent,
    declarer.operator.name,
    declarer.operator.domain,
    declarer.key.publicKey,
    'alpha  EXAMPLE, ltd.',
    'Alpha Exam\u200Bple Ltd',
    'The planner team at Alpha Example Ltd',
    'https://alpha.example/agents/another-agent',
    'reviewer@alpha.example',
  ];
  for (const name of ['independent-explanation.md', 'verdict.json']) {
    for (const author of authors) {
      assert.match(problemsAfter(setAuthor(name, author)), new RegExp(`${name} names the declarer`), `${name}: ${author}`);
    }
  }
});

test('AC-08 an author who is not the declarer is accepted', () => {
  for (const author of ['Jane Doe', 'https://reviewer.example/agents/reader', 'Alphabet Examples']) {
    assert.equal(problemsAfter(setAuthor('verdict.json', author)), '', author);
  }
});

test('AC-08 an explanation or verdict with no author, text, verdict or reasons fails', () => {
  const md = 'independent-explanation.md';
  const cases = [
    [(t) => t.edit(md, (s) => s.replace(/^author:.*\n/m, '')), /exactly one "author:" line/],
    [setAuthor(md, ''), /exactly one "author:" line/],
    [(t) => t.edit(md, (s) => s.replace(/^(author:.*)$/m, '$1\n$1')), /exactly one "author:" line/],
    [(t) => t.edit(md, () => 'No header here.\n'), /must start with a header/],
    [(t) => t.edit(md, () => '---\nauthor: Jane Doe\n---\n\n'), /has no explanation text/],
    [(t) => t.json('verdict.json', (v) => { delete v.author; }), /verdict\.json does not match its schema/],
    [(t) => t.json('verdict.json', (v) => { v.verdict = 'maybe'; }), /verdict\.json does not match its schema/],
    [(t) => t.json('verdict.json', (v) => { v.reasons = []; }), /verdict\.json does not match its schema/],
    [(t) => t.json('verdict.json', (v) => { v.reasons = ['  ']; }), /verdict\.json does not match its schema/],
    [(t) => t.edit('verdict.json', () => 'agree'), /verdict\.json is not valid JSON/],
  ];
  for (const [change, expected] of cases) assert.match(problemsAfter(change), expected);
});

test('a disagree verdict with reasons passes, and so do Windows line endings', () => {
  assert.equal(problemsAfter((t) => t.json('verdict.json', (v) => { v.verdict = 'disagree'; })), '');
  assert.equal(problemsAfter((t) => t.edit('independent-explanation.md', (s) => s.replace(/\n/g, '\r\n'))), '');
});
