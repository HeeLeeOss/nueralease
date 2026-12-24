// The registry check. The layout it enforces is described in registry/README.md.
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { idOf, verifySig } from './core.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const FILES = ['declaration.json', 'independent-explanation.md', 'verdict.json'];

const ajv = new Ajv2020({ allErrors: true, strictTypes: false });
addFormats(ajv);
const readSchema = (...p) => JSON.parse(readFileSync(join(ROOT, ...p), 'utf8'));
for (const f of readdirSync(join(ROOT, 'spec', 'schemas')).filter((f) => f.endsWith('.json'))) {
  ajv.addSchema(readSchema('spec', 'schemas', f));
}
const validDeclaration = ajv.getSchema('https://heeleeoss.github.io/nueralease/spec/v0.1/declaration.schema.json');
const validVerdict = ajv.compile(readSchema('registry', 'verdict.schema.json'));

const schemaErrors = (validate) =>
  validate.errors.map((e) => `${e.instancePath || '(top level)'} ${e.message}`).join('; ');

/** Names used twice in one object. JSON.parse keeps only the last, so a reader could be misled. */
function duplicateKeys(text) {
  const tokens = text.match(/"(?:[^"\\]|\\.)*"|[{}[\]:]/g) ?? [];
  const open = [];
  const found = [];
  tokens.forEach((t, i) => {
    if (t === '{' || t === '[') open.push(new Set());
    else if (t === '}' || t === ']') open.pop();
    else if (t !== ':' && tokens[i + 1] === ':') {
      const key = JSON.parse(t);
      if (open.at(-1).has(key)) found.push(key);
      open.at(-1).add(key);
    }
  });
  return found;
}

/** Parses JSON text; records a problem and returns undefined when it cannot be trusted. */
function parseJson(name, text, problems) {
  let value;
  try { value = JSON.parse(text); } catch (e) {
    problems.push(`${name} is not valid JSON: ${e.message}`);
    return undefined;
  }
  const twice = duplicateKeys(text);
  if (twice.length) problems.push(`${name} repeats a field name: ${twice.join(', ')}`);
  return value;
}

/** The words of a name: letters and digits only, ignoring case, punctuation and invisible characters. */
const words = (s) =>
  s.normalize('NFKC').replace(/\p{Cf}/gu, '').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** The declarer's name that `author` contains, or undefined when it contains none. */
export function namesDeclarer(author, declarer) {
  const inAuthor = ` ${words(author).join(' ')} `;
  return [
    declarer?.agent,
    declarer?.operator?.name,
    declarer?.operator?.domain,
    declarer?.operator?.contact,
    declarer?.key?.publicKey,
  ].find((name) => typeof name === 'string' && words(name).length && inAuthor.includes(` ${words(name).join(' ')} `));
}

/** The layout of independent-explanation.md: `---`, `key: value` lines, `---`, then the text. */
export const EXPLANATION_LAYOUT = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/;

/** Checks independent-explanation.md and returns its author. */
function parseExplanation(text, problems) {
  const name = 'independent-explanation.md';
  const match = EXPLANATION_LAYOUT.exec(text);
  if (!match) {
    problems.push(`${name} must start with a header between two "---" lines that names the author`);
    return undefined;
  }
  const authors = [...match[1].matchAll(/^author:(.*)$/gm)].map((m) => m[1].trim());
  if (!match[2].trim()) problems.push(`${name} has no explanation text`);
  if (authors.length !== 1 || !words(authors[0]).length) {
    problems.push(`${name} must name its author on exactly one "author:" line`);
    return undefined;
  }
  return authors[0];
}

function declarationProblems(text, folder, problems) {
  const declaration = parseJson('declaration.json', text, problems);
  if (declaration === undefined) return undefined;
  if (!validDeclaration(declaration)) {
    problems.push(`declaration.json does not match the declaration schema: ${schemaErrors(validDeclaration)}`);
  }
  if (declaration === null || typeof declaration !== 'object') return undefined;

  // Recomputed even when the schema fails, so that one run reports everything that is wrong.
  try {
    const id = idOf(declaration);
    if (declaration.id !== id) problems.push(`declaration.json id is not the hash of its content (expected ${id})`);
    if (folder !== id.split(':').at(-1)) problems.push(`folder name must be the hex part of the id (${id.split(':').at(-1)})`);
  } catch (e) {
    problems.push(`declaration.json id cannot be computed: ${e.message}`);
  }
  let signed = false;
  try {
    signed = verifySig(declaration, declaration.declarer.key.publicKey, declaration.signature.value);
  } catch { /* a missing or unusable key or signature does not verify */ }
  if (!signed) problems.push('declaration.json signature does not verify against the declarer\'s key');
  return declaration;
}

/** Everything wrong with one declaration folder. An empty list means it passes. */
export function folderProblems(dir, folder) {
  const problems = [];
  if (!lstatSync(dir).isDirectory()) return ['is not a folder'];
  const text = {};
  for (const entry of readdirSync(dir)) {
    if (!FILES.includes(entry)) problems.push(`unexpected file ${entry}`);
    else if (!lstatSync(join(dir, entry)).isFile()) problems.push(`${entry} is not an ordinary file`);
    else text[entry] = readFileSync(join(dir, entry), 'utf8');
  }
  for (const f of FILES) if (!(f in text)) problems.push(`${f} is missing`);

  const declaration = 'declaration.json' in text
    ? declarationProblems(text['declaration.json'], folder, problems) : undefined;

  const independent = (file, author) => {
    const name = author && namesDeclarer(author, declaration?.declarer);
    if (name) problems.push(`${file} names the declarer ("${name}") as its author`);
  };

  if ('independent-explanation.md' in text) {
    independent('independent-explanation.md', parseExplanation(text['independent-explanation.md'], problems));
  }
  if ('verdict.json' in text) {
    const verdict = parseJson('verdict.json', text['verdict.json'], problems);
    if (verdict !== undefined) {
      if (!validVerdict(verdict)) problems.push(`verdict.json does not match its schema: ${schemaErrors(validVerdict)}`);
      if (typeof verdict?.author === 'string') independent('verdict.json', verdict.author);
    }
  }
  return problems;
}

/** Checks every entry under `dir`. Returns one `{ folder, problems }` per declaration folder. */
export function checkRegistry(dir) {
  return readdirSync(dir)
    .filter((entry) => entry !== '.gitkeep')
    .sort()
    .map((folder) => ({ folder, problems: folderProblems(join(dir, folder), folder) }));
}
