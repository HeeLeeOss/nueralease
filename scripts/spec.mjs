// Builds the signed worked examples and checks the spec.
//   node scripts/spec.mjs build   regenerate spec/examples/*.json from spec/examples/src
//   node scripts/spec.mjs check   validate examples against schemas, recompute ids, verify signatures,
//                                 and prove that the rules reject what they should
//
// The keys used here are derived from fixed public labels. They are TEST KEYS.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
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

/** True when `value` is a valid Ed25519 signature of the object's signing bytes by `publicKey`. */
export function verifySig(obj, publicKey, value) {
  const key = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: publicKey }, format: 'jwk' });
  return verify(null, signingBytes(obj), key, Buffer.from(value, 'base64url'));
}

// ---- trade types ------------------------------------------------------------

/** Every term name a trade type's terms schema uses: property names and required terms, at any depth. */
export function termNames(schema, out = []) {
  if (Array.isArray(schema)) { schema.forEach((s) => termNames(s, out)); return out; }
  if (schema === null || typeof schema !== 'object') return out;
  for (const [k, v] of Object.entries(schema)) {
    if (k === 'properties' && v && typeof v === 'object') out.push(...Object.keys(v));
    if (k === 'required' && Array.isArray(v)) out.push(...v.filter((x) => typeof x === 'string'));
    termNames(v, out);
  }
  return out;
}

/** Terms whose names mention price, payment or currency (or the words that stand for them). */
const MONEY_TERM = /price|payment|currency|\bpay(?!load)|\bfee|cost|billing|invoice|money/i;
export const moneyTerms = (termsSchema) => termNames(termsSchema).filter((n) => MONEY_TERM.test(n));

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

function check() {
  let failures = 0;
  const ok = (cond, msg) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failures++; };

  const ajv = new Ajv2020({ allErrors: true, strictTypes: false });
  addFormats(ajv);
  const schemaFiles = readdirSync(join(SPEC, 'schemas')).filter((f) => f.endsWith('.json'));
  for (const f of schemaFiles) ajv.addSchema(readJson('schemas', f));
  const base = 'https://heeleeoss.github.io/nueralease/spec/v0.1/';
  const validator = (type) => ajv.getSchema(`${base}${type}.schema.json`);
  const valid = (obj) => validator(obj.type)(obj);

  // trade types: each is valid, approved, named for its id, has a terms schema that compiles, and names no money term
  const termsAjv = new Ajv2020({ allErrors: true, strictTypes: false });
  addFormats(termsAjv);
  const tradeTypes = {};
  const termsValidators = {};
  for (const f of readdirSync(join(SPEC, 'trade-types')).filter((f) => f.endsWith('.json'))) {
    const t = readJson('trade-types', f);
    tradeTypes[t.id] = t;
    ok(valid(t), `${f} matches trade-type schema`);
    ok(f === `${t.id}.json`, `${f} is named for its id`);
    ok(t.status === 'approved', `${f} is approved`);
    let compiled = null;
    try { compiled = termsAjv.compile(t.termsSchema); } catch (e) { compiled = null; }
    ok(!!compiled, `${f} terms schema compiles as JSON Schema 2020-12`);
    if (compiled) termsValidators[t.id] = compiled;
    const money = moneyTerms(t.termsSchema);
    ok(money.length === 0, `${f} names no price, payment or currency term${money.length ? ' (' + money.join(', ') + ')' : ''}`);
  }
  for (const id of ['adopt-format', 'data-for-data', 'capability-for-data', 'translation-provision']) {
    ok(!!tradeTypes[id], `trade type "${id}" is present`);
  }

  // an offer or contract must name an approved trade type and its terms must satisfy that type's termsSchema
  const termsProblem = (tradeType, terms) => {
    const t = tradeTypes[tradeType?.id];
    if (!t) return `unknown trade type "${tradeType?.id}"`;
    if (t.version !== tradeType.version) return `trade type "${t.id}" is version ${t.version}, not ${tradeType.version}`;
    if (t.status !== 'approved') return `trade type "${t.id}" is not approved`;
    const v = termsValidators[t.id];
    if (!v) return `trade type "${t.id}" has no usable terms schema`;
    return v(terms) ? null : 'terms do not satisfy the trade type: ' + termsAjv.errorsText(v.errors);
  };

  // every example: schema, id, signature(s)
  const ex = {};
  const seen = new Set();
  for (const f of readdirSync(join(SPEC, 'examples')).filter((f) => f.endsWith('.json'))) {
    const o = (ex[f] = readJson('examples', f));
    const v = validator(o.type);
    if (!v) { ok(false, `${f} has no schema for type "${o.type}"`); continue; }
    const pass = v(o);
    seen.add(o.type);
    ok(pass, `${f} matches ${o.type} schema${pass ? '' : ' ' + JSON.stringify(v.errors)}`);
    if (ID_PREFIX[o.type]) ok(o.id === idOf(o), `${f} id is the hash of its content`);
    if (o.type === 'declaration') ok(verifySig(o, o.declarer.key.publicKey, o.signature.value), `${f} signature verifies`);
    if (o.type === 'offer' || o.type === 'response') ok(verifySig(o, o.from.key.publicKey, o.signature.value), `${f} signature verifies`);
    if (o.type === 'contract') {
      ok(o.signatures.length === o.parties.length, `${f} has one signature per party`);
      for (const p of o.parties) {
        const s = o.signatures.find((s) => s.agent === p.agent);
        ok(!!s && verifySig(o, p.key.publicKey, s.value), `${f} signed by ${p.agent}`);
      }
    }
  }
  for (const type of ['declaration', 'envelope', 'offer', 'response', 'contract', 'well-known']) {
    ok(seen.has(type), `there is a worked example of type "${type}"`);
  }

  // the worked negotiation: each step cites the one before (AC-06)
  const offer = ex['offer.json'], counter = ex['counter-offer.json'], response = ex['response.json'];
  const c = ex['contract.json'], env = ex['envelope.json'], d = ex['declaration-readable.json'];
  ok(counter.inReplyTo === offer.id, 'counter-offer replies to the offer');
  ok(counter.from.agent === offer.to && counter.to === offer.from.agent, 'counter-offer comes from the party the offer was sent to');
  ok(response.offer === counter.id && response.decision === 'accept', 'response accepts the counter-offer');
  ok(response.from.agent === counter.to, 'acceptance comes from the party the counter-offer was sent to');
  ok(c.offer === counter.id && c.acceptance === response.id, 'contract cites the accepted offer and the acceptance');
  ok(canonicalize(c.terms) === canonicalize(counter.terms), 'contract terms are the accepted offer\'s terms');
  ok(c.declarations.every((id) => id === d.id), 'contract names the declared format');

  // the worked trades name an approved trade type and satisfy its terms
  for (const f of ['offer.json', 'counter-offer.json', 'contract.json']) {
    const problem = termsProblem(ex[f].tradeType, ex[f].terms);
    ok(problem === null, `${f} names an approved trade type and its terms satisfy it${problem ? ' (' + problem + ')' : ''}`);
  }

  // the envelope: cites the contract, is signed by its sender, and its hash matches the payload
  const sender = c.parties.find((p) => p.agent === env.sender);
  ok(env.contract === c.id && env.declaration === d.id, 'envelope cites the contract and the declaration');
  ok(!!sender && verifySig(env, sender.key.publicKey, env.signature.value), 'envelope signature verifies against the sender\'s key in the contract');
  const payload = d.format.samples[0].payload;
  ok(env.payloadHash === 'sha256:' + sha256hex(Buffer.from(payload, 'utf8')), 'envelope payload hash matches the payload');

  // rejection cases: the rules must refuse these
  const tampered = structuredClone(d);
  tampered.intent.retention = 'Forever.';
  ok(!verifySig(tampered, d.declarer.key.publicKey, d.signature.value), 'AC-03 a declaration changed after signing fails signature verification');
  ok(idOf(tampered) !== d.id, 'AC-03 a declaration changed after signing has a different id');
  const unsigned = structuredClone(d); delete unsigned.signature;
  ok(!valid(unsigned), 'AC-03 a declaration with no signature fails the schema');
  const wrongKey = ex['declaration-opaque.json'].declarer.key.publicKey;
  ok(!verifySig(d, wrongKey, d.signature.value), 'AC-03 a signature does not verify against another agent\'s key');

  const noSchema = structuredClone(d); delete noSchema.format.schema;
  ok(!valid(noSchema), 'AC-04 "verifiable" with no schema or decoder is rejected');
  const withDecoder = structuredClone(noSchema);
  withDecoder.format.decoder = { description: 'Parse as JSON.' };
  ok(valid(withDecoder), 'AC-04 "verifiable" with a decoder and no schema is accepted');
  const verifiableNoSamples = structuredClone(d); delete verifiableNoSamples.format.samples;
  ok(!valid(verifiableNoSamples), 'AC-04 "verifiable" with no samples is rejected');
  const partialNoSamples = structuredClone(d);
  partialNoSamples.format.verifiability = 'partial'; delete partialNoSamples.format.samples;
  ok(!valid(partialNoSamples), 'AC-04 "partial" with no samples is rejected');
  const opaque = ex['declaration-opaque.json'];
  ok(opaque.format.verifiability === 'opaque' && !opaque.format.schema && !opaque.format.decoder && !opaque.format.samples && valid(opaque),
    'AC-04 "opaque" with no schema, decoder or samples is accepted');

  const oneSig = structuredClone(c); oneSig.signatures.pop();
  ok(!valid(oneSig), 'AC-06 a contract with one signature is rejected');
  const swapped = structuredClone(c); swapped.terms.duration = 'P365D';
  ok(!verifySig(swapped, c.parties[0].key.publicKey, c.signatures[0].value), 'AC-06 a contract changed after signing fails signature verification');
  const envTampered = { ...env, payloadHash: 'sha256:' + '0'.repeat(64) };
  ok(!verifySig(envTampered, sender.key.publicKey, env.signature.value), 'an envelope changed after signing fails signature verification');

  // trade rejection cases: an offer whose terms do not satisfy its trade type is refused
  const noDuration = structuredClone(offer.terms); delete noDuration.duration;
  ok(termsProblem(offer.tradeType, noDuration) !== null, 'AC-05 an offer missing a required term (duration) is rejected');
  const extraPrice = { ...offer.terms, price: '5 EUR' };
  ok(termsProblem(offer.tradeType, extraPrice) !== null, 'AC-05 an offer with a price term is rejected');
  ok(termsProblem({ id: 'sell-data', version: '1.0' }, offer.terms) !== null, 'AC-05 an offer naming an unknown trade type is rejected');
  ok(termsProblem({ id: 'adopt-format', version: '2.0' }, offer.terms) !== null, 'AC-05 an offer naming another version of a trade type is rejected');
  ok(termsProblem(offer.tradeType, offer.terms) === null, 'AC-05 the worked offer\'s terms satisfy its trade type');

  // money rule: a trade type whose terms name price, payment or currency fails the check
  for (const name of ['price', 'paymentTerms', 'currency']) {
    const priced = structuredClone(tradeTypes['adopt-format']);
    priced.termsSchema.properties[name] = { type: 'string' };
    priced.termsSchema.required = [...priced.termsSchema.required, name];
    ok(moneyTerms(priced.termsSchema).includes(name), `AC-05 a trade type whose terms name "${name}" is flagged by the money check`);
  }
  ok(moneyTerms(tradeTypes['data-for-data'].termsSchema).length === 0, 'AC-05 a trade type with no money term is not flagged');
  ok(moneyTerms({ properties: { payload: {} } }).length === 0, 'AC-05 "payload" is not mistaken for a payment term');

  console.log(failures ? `\n${failures} failure(s)` : '\nall checks passed');
  process.exit(failures ? 1 : 0);
}

const cmd = process.argv[2];
if (cmd === 'build') build();
else if (cmd === 'check') check();
else { console.error('usage: node scripts/spec.mjs build|check'); process.exit(2); }
