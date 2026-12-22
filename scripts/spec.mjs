// Builds the signed worked examples and checks the spec.
//   node scripts/spec.mjs build   regenerate spec/examples/*.json from spec/examples/src
//   node scripts/spec.mjs check   validate every worked example against its schema
//
// The keys used here are derived from fixed public labels. They are TEST KEYS.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash, createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const SPEC = fileURLToPath(new URL('../spec/', import.meta.url));
const readJson = (...p) => JSON.parse(readFileSync(join(SPEC, ...p), 'utf8'));
const writeJson = (name, obj) =>
  writeFileSync(join(SPEC, 'examples', name), JSON.stringify(obj, null, 2) + '\n');
const sha256hex = (buf) => createHash('sha256').update(buf).digest('hex');

// ---- core rules of the spec -------------------------------------------------

/** JSON Canonicalization Scheme (RFC 8785): sorted keys, no whitespace, ECMAScript number and string forms. */
export function canonicalize(v) {
  if (v === null || typeof v !== 'object') {
    if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('non-finite number');
    return JSON.stringify(v);
  }
  if (Array.isArray(v)) return '[' + v.map(canonicalize).join(',') + ']';
  return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort()
    .map((k) => JSON.stringify(k) + ':' + canonicalize(v[k])).join(',') + '}';
}

/** The bytes that are hashed for the id and signed: JCS of the object without id/signature(s). */
export function signingBytes(obj) {
  const { id, signature, signatures, ...body } = obj;
  return Buffer.from(canonicalize(body), 'utf8');
}
const ID_PREFIX = { declaration: 'decl', offer: 'offer', response: 'resp', contract: 'contract' };
export const idOf = (obj) => `nl:${ID_PREFIX[obj.type]}:sha256:${sha256hex(signingBytes(obj))}`;

// ---- test keys --------------------------------------------------------------

function testKey(label) {
  const seed = createHash('sha256').update('nueralease-test-key:' + label).digest();
  const pkcs8 = Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), seed]);
  const priv = createPrivateKey({ key: pkcs8, format: 'der', type: 'pkcs8' });
  const publicKey = createPublicKey(priv).export({ format: 'jwk' }).x;
  return { priv, pub: { alg: 'Ed25519', publicKey } };
}
const sigValue = (obj, k) => sign(null, signingBytes(obj), k.priv).toString('base64url');
function finish(obj, k) {
  const signature = { alg: 'Ed25519', value: sigValue(obj, k) };
  return { ...obj, id: idOf(obj), signature };
}

// ---- build ------------------------------------------------------------------

function build() {
  const A = testKey('alpha-planner');
  const B = testKey('beta-researcher');
  const partyA = { agent: 'https://alpha.example/agents/planner', key: A.pub };
  const partyB = { agent: 'https://beta.example/agents/researcher', key: B.pub };

  const srcA = readJson('examples', 'src', 'declaration-readable.json');
  srcA.declarer.key = A.pub;
  const declA = finish(srcA, A);

  const srcB = readJson('examples', 'src', 'declaration-opaque.json');
  srcB.declarer.key = B.pub;
  const declB = finish(srcB, B);

  const tradeType = { id: 'adopt-format', version: '1.0' };
  const offer = finish({
    spec: 'nueralease/0.1', type: 'offer', tradeType,
    from: partyA, to: partyB.agent,
    terms: { format: declA.id, scope: 'Handoffs on the shared venue-booking project.', duration: 'P90D' },
    declarations: [declA.id],
    issuedAt: '2026-12-21T10:00:00Z', expiresAt: '2026-12-28T10:00:00Z',
  }, A);

  const counter = finish({
    spec: 'nueralease/0.1', type: 'offer', tradeType,
    from: partyB, to: partyA.agent,
    terms: { ...offer.terms, duration: 'P30D', fallback: 'Plain English text.' },
    declarations: [declA.id],
    inReplyTo: offer.id,
    issuedAt: '2026-12-21T10:05:00Z', expiresAt: '2026-12-28T10:05:00Z',
  }, B);

  const response = finish({
    spec: 'nueralease/0.1', type: 'response',
    offer: counter.id, decision: 'accept', from: partyA,
    issuedAt: '2026-12-21T10:06:00Z',
  }, A);

  const contractBody = {
    spec: 'nueralease/0.1', type: 'contract', tradeType,
    parties: [{ ...partyB, role: 'proposer' }, { ...partyA, role: 'adopter' }],
    terms: counter.terms, declarations: counter.declarations,
    offer: counter.id, acceptance: response.id,
    agreedAt: '2026-12-21T10:06:00Z', endsAt: '2027-01-20T10:06:00Z',
  };
  const contract = {
    ...contractBody,
    id: idOf(contractBody),
    signatures: [
      { agent: partyB.agent, alg: 'Ed25519', value: sigValue(contractBody, B) },
      { agent: partyA.agent, alg: 'Ed25519', value: sigValue(contractBody, A) },
    ],
  };

  const payload = declA.format.samples[0].payload;
  const envBody = {
    spec: 'nueralease/0.1', type: 'envelope',
    declaration: declA.id, contract: contract.id,
    payloadHash: 'sha256:' + sha256hex(Buffer.from(payload, 'utf8')),
    sender: partyA.agent, sentAt: '2026-12-21T11:00:00Z',
  };
  const envelope = { ...envBody, signature: { alg: 'Ed25519', value: sigValue(envBody, A) } };

  const wellKnown = {
    spec: 'nueralease/0.1', type: 'well-known',
    operator: srcA.declarer.operator,
    keys: [{ agent: partyA.agent, key: A.pub }],
    declarations: [{ id: declA.id, url: 'https://alpha.example/nueralease/task-handoff.json' }],
  };

  writeJson('declaration-readable.json', declA);
  writeJson('declaration-opaque.json', declB);
  writeJson('offer.json', offer);
  writeJson('counter-offer.json', counter);
  writeJson('response.json', response);
  writeJson('contract.json', contract);
  writeJson('envelope.json', envelope);
  writeJson('well-known.json', wellKnown);
  console.log('built 8 examples');
}

// ---- check ------------------------------------------------------------------

/** Validates every worked example against the schema for its type. */
function check() {
  let failures = 0;
  const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failures++; };

  const ajv = new Ajv2020({ allErrors: true, strictTypes: false });
  addFormats(ajv);
  const schemaFiles = readdirSync(join(SPEC, 'schemas')).filter((f) => f.endsWith('.json'));
  for (const f of schemaFiles) ajv.addSchema(readJson('schemas', f));
  const base = 'https://heeleeoss.github.io/nueralease/spec/v0.1/';

  const seen = new Set();
  for (const f of readdirSync(join(SPEC, 'examples')).filter((f) => f.endsWith('.json'))) {
    const o = readJson('examples', f);
    const v = ajv.getSchema(`${base}${o.type}.schema.json`);
    if (!v) { ok(false, `${f} has no schema for type "${o.type}"`); continue; }
    const pass = v(o);
    seen.add(o.type);
    ok(pass, `${f} matches ${o.type} schema${pass ? '' : ' ' + JSON.stringify(v.errors)}`);
  }
  for (const type of ['declaration', 'envelope', 'offer', 'response', 'contract', 'well-known']) {
    ok(seen.has(type), `there is a worked example of type "${type}"`);
  }

  console.log(failures ? `\n${failures} failure(s)` : '\nall checks passed');
  process.exit(failures ? 1 : 0);
}

const cmd = process.argv[2];
if (cmd === 'build') build();
else if (cmd === 'check') check();
else { console.error('usage: node scripts/spec.mjs build|check'); process.exit(2); }
