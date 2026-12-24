// Core rules of the spec (section 3): canonical form, ids and signatures.
// Shared by the spec checker and the registry check.
import { createHash, createPublicKey, verify } from 'node:crypto';

export const sha256hex = (buf) => createHash('sha256').update(buf).digest('hex');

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
export const ID_PREFIX = { declaration: 'decl', offer: 'offer', response: 'resp', contract: 'contract' };
export const idOf = (obj) => `nl:${ID_PREFIX[obj.type]}:sha256:${sha256hex(signingBytes(obj))}`;

/** True when `value` is a valid Ed25519 signature of the object's signing bytes by `publicKey`. */
export function verifySig(obj, publicKey, value) {
  const key = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: publicKey }, format: 'jwk' });
  return verify(null, signingBytes(obj), key, Buffer.from(value, 'base64url'));
}
