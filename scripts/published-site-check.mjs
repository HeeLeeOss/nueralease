// Fetches every reading channel and one declaration page from the published site, and fails on any
// missing or malformed response (AC-10, AC-15). Each line of output is one check.
//   node scripts/published-site-check.mjs                  checks the public address
//   node scripts/published-site-check.mjs <base-address>   checks another copy of the site, e.g. a local server
// It uses only Node.js built-ins, so the deploy workflow can run it without installing packages.
// Environment: PUBLISHED_CHECK_ATTEMPTS (default 3) tries each address that long, 10 seconds apart,
// because Pages can take a moment to serve a new deployment.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
// The public address of the site. It must match SITE in scripts/channels.mjs.
const SITE = 'https://heeleeoss.github.io/nueralease/';
const STATEMENT = 'This site shows what was declared. It does not certify that anything is safe';
const ATTEMPTS = Math.max(1, Number(process.env.PUBLISHED_CHECK_ATTEMPTS) || 3);
const RETRY_MS = 10_000;
const TIMEOUT_MS = 30_000;

const base = process.argv[2] ?? SITE;
if (!base.endsWith('/')) {
  console.log(`FAIL base address must end with "/": ${base}`);
  process.exit(1);
}

/** The address to fetch for a canonical address on the public site (the form the files use). */
const toBase = (url) => (url.startsWith(SITE) ? base + url.slice(SITE.length) : url);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const need = (ok, message) => { if (!ok) throw new Error(message); };

const results = [];
function report(ok, name, url, note) {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}\n     ${url}\n     ${note}`);
}

async function get(url) {
  let last = 'no response';
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
      const body = await res.text();
      if (res.ok) return { res, body };
      last = `HTTP ${res.status}`;
    } catch (e) {
      last = `request failed: ${e.cause?.message ?? e.message}`;
    }
    if (attempt < ATTEMPTS) await sleep(RETRY_MS);
  }
  throw new Error(`${last}`);
}

/** Fetches `url` and runs `validate(body)`, which throws when the response is missing or malformed. */
async function check(name, url, validate) {
  try {
    const { res, body } = await get(url);
    need(body.trim().length > 0, 'the response body is empty');
    const note = validate(body, res);
    report(true, name, url, `HTTP ${res.status}, ${body.length} bytes${note ? `, ${note}` : ''}`);
    return body;
  } catch (e) {
    report(false, name, url, e.message);
    return null;
  }
}

function parseJson(body) {
  try {
    return JSON.parse(body);
  } catch (e) {
    throw new Error(`not valid JSON: ${e.message}`);
  }
}

// ---- the checks -------------------------------------------------------------

// The schemas and the registry are read from this checkout. They are what the site was built from.
const schemaDir = join(ROOT, 'spec', 'schemas');
const schemaFiles = readdirSync(schemaDir).filter((f) => f.endsWith('.json')).sort();
const registryDir = join(ROOT, 'registry', 'declarations');
const localDeclarations = readdirSync(registryDir).filter((f) => existsSync(join(registryDir, f, 'declaration.json')));

console.log(`Published site check for ${base}\n`);

await check('llms.txt', toBase(`${SITE}llms.txt`), (body) => {
  need(body.startsWith('# Nueralease\n'), 'does not start with the title "# Nueralease"');
  need(body.includes('## Pages') && body.includes('## Data'), 'is missing the Pages or Data section');
  need(body.includes(STATEMENT), 'does not carry the statement that the site certifies nothing');
  for (const path of ['index.json', '.well-known/nueralease.json', ...schemaFiles.map((f) => `spec/v0.1/${f}`)]) {
    need(body.includes(`](${SITE}${path})`), `does not link to ${path}`);
  }
  return 'title, sections and links present';
});

await check('llms-full.txt', toBase(`${SITE}llms-full.txt`), (body) => {
  need(body.startsWith('# Nueralease\n'), 'does not start with the title "# Nueralease"');
  const copies = body.match(/^Address: https:\/\/\S+\.md$/gm) ?? [];
  need(copies.length >= 2, `contains ${copies.length} markdown copies, expected at least 2`);
  need(body.includes(`Address: ${SITE}index.html.md`), 'does not contain the home page copy');
  return `${copies.length} markdown copies included`;
});

await check('markdown copy (home page)', toBase(`${SITE}index.html.md`), (body) => {
  need(body.startsWith('# What AI models say about how they talk to each other'), 'does not start with the home page title');
  need(body.includes(STATEMENT), 'does not carry the statement that the site certifies nothing');
  return 'title and statement present';
});

const indexBody = await check('registry index', toBase(`${SITE}index.json`), (body) => {
  const index = parseJson(body);
  need(index.spec === 'nueralease/0.1', `spec is ${JSON.stringify(index.spec)}, expected "nueralease/0.1"`);
  need(Array.isArray(index.declarations), 'declarations is not a list');
  need(index.declarations.length === localDeclarations.length,
    `lists ${index.declarations.length} declarations, the registry has ${localDeclarations.length}`);
  for (const d of index.declarations) {
    need(typeof d.id === 'string' && d.id.length > 0, 'a declaration has no id');
    need(['agree', 'disagree'].includes(d.verdict), `declaration ${d.id} has verdict ${JSON.stringify(d.verdict)}`);
    need(['verifiable', 'partial', 'opaque'].includes(d.verifiability), `declaration ${d.id} has verifiability ${JSON.stringify(d.verifiability)}`);
    need(typeof d.page === 'string' && d.page.startsWith(SITE), `declaration ${d.id} has no page address`);
    need(typeof d.markdown === 'string' && d.markdown.startsWith(SITE), `declaration ${d.id} has no markdown address`);
  }
  return `${index.declarations.length} declarations`;
});

for (const file of schemaFiles) {
  const local = readFileSync(join(schemaDir, file), 'utf8');
  const url = toBase(`${SITE}spec/v0.1/${file}`);
  await check(`schema ${file}`, url, (body) => {
    const schema = parseJson(body);
    need(schema.$id === `${SITE}spec/v0.1/${file}`, `$id is ${JSON.stringify(schema.$id)}`);
    need(body === local, 'is not the same as the schema in this checkout');
    return 'same as the schema in this checkout';
  });
}

await check('well-known document', toBase(`${SITE}.well-known/nueralease.json`), (body) => {
  const doc = parseJson(body);
  need(doc.spec === 'nueralease/0.1', `spec is ${JSON.stringify(doc.spec)}, expected "nueralease/0.1"`);
  need(doc.type === 'well-known', `type is ${JSON.stringify(doc.type)}, expected "well-known"`);
  need(doc.operator && typeof doc.operator.name === 'string', 'operator.name is missing');
  need(Array.isArray(doc.keys), 'keys is not a list');
  need(Array.isArray(doc.declarations), 'declarations is not a list');
  return 'spec, type, operator, keys and declarations present';
});

// One declaration page, the first one the registry index lists.
let first = null;
try {
  first = JSON.parse(indexBody ?? 'null')?.declarations?.[0] ?? null;
} catch {
  first = null;
}
if (first) {
  await check(`declaration page ${first.id.slice(0, 12)}`, toBase(first.page), (body) => {
    need(/^<!doctype html>/i.test(body.trimStart()), 'does not start with an HTML doctype');
    need(body.includes('<div class="explanations">'), 'has no side-by-side explanations');
    need(body.includes(STATEMENT), 'does not carry the statement that the site certifies nothing');
    need(!/<script\b/i.test(body), 'contains a script');
    return 'both explanations and the statement present';
  });
} else {
  report(false, 'declaration page', `${base}declarations/`, 'no declaration address to check, because the registry index did not load');
}

const passed = results.filter(Boolean).length;
console.log(`\n${passed} of ${results.length} checks passed for ${base}`);
process.exit(passed === results.length ? 0 : 1);
