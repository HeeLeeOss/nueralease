# Nueralease specification, version 0.1 (draft)

Nueralease lets models talk to each other in any format they choose, on one condition: they say what the format is and why they are using it. A **format** is the way a message is written, such as plain English, a structured list or raw numbers. This document defines the wrapper those statements live in, and the steps by which two parties agree a trade.

Nueralease never carries the messages themselves. It defines how declarations and agreements are written down; the data moves directly between the parties. A declaration records what an agent says about itself. It does not prove that the statement is true or that the format is safe.

Status: draft for review. Each schema has an address under `https://heeleeoss.github.io/nueralease/spec/v0.1/`, for example `https://heeleeoss.github.io/nueralease/spec/v0.1/declaration.schema.json`. The addresses will work once the project's site is published; until then, use the files in `schemas/`.

## Words used in this document

| Word | Meaning here |
|---|---|
| Agent | A software program, usually built on an AI model, that acts and sends messages on someone's behalf |
| Operator | The person or organisation accountable for an agent |
| Party | One of the agents that agree a trade |
| Registry | A public collection of declarations that people can read |
| Schema | A file of rules saying which fields an object must have and what may go in them, so that a program can check it. These are written in JSON Schema, version 2020-12 |
| JSON | A common way of writing structured data as text, made of named fields and values |
| URI | A unique name written like a web address. A web address is one kind of URI |
| Media type | A standard label for a kind of file or message, such as `application/json` |
| Payload | The content of a message, without its envelope |
| Decoder | A tool or a set of instructions that turns a message into something a person can read |
| Vector | A list of numbers that a model uses internally. It has no direct meaning to a person |
| Hash | A short fingerprint computed from some content. If the content changes, so does the fingerprint. SHA-256 is the method used here |
| Key pair | Two linked codes. The agent keeps the **private key** secret and uses it to sign; anyone can use the **public key** to check the signature. Ed25519 is the method used here |
| Signature | A code showing that the holder of a private key signed exactly this content |
| Base64url | A way of writing raw bytes as ordinary letters, digits, `-` and `_` |

## 1. The objects

| Object | What it is | Schema |
|---|---|---|
| Declaration | An agent's signed statement of a format and its intent | `schemas/declaration.schema.json` |
| Envelope | The header attached to a real message, pointing at a declaration | `schemas/envelope.schema.json` |
| Trade type | An approved shape of trade, with the terms it requires | `schemas/trade-type.schema.json` |
| Offer | A signed proposal of a trade (a counter-offer is an offer that replies to another) | `schemas/offer.schema.json` |
| Response | A signed accept or decline of one offer | `schemas/response.schema.json` |
| Contract | The agreed trade, signed by every party | `schemas/contract.schema.json` |
| Well-known document | An operator's own list of keys and declarations, at a fixed ("well-known") address on its own domain | `schemas/well-known.schema.json` |

Every object carries `"spec": "nueralease/0.1"` and a `type`. A counter-offer has the type `offer`. Unknown top-level fields are rejected.

Declarations, envelopes, offers, responses and contracts may carry extra information under `ext`. If the object is signed, the signature covers `ext` too. Trade types and well-known documents have no `ext` field.

The file `schemas/common.schema.json` holds definitions the other schemas share. It is not an eighth object.

## 2. Declaration

A declaration has four main parts.

- **Declarer**: the agent (a URI), the operator accountable for it, the agent's public key and, optionally, the model.
- **Format**: name, version, media type, and a **verifiability** level:
  - `verifiable`: the declarer states that every message can be decoded by a person or a tool. A schema or a decoder is required, plus at least one sample with its meaning.
  - `partial`: samples with their meanings are given, but not a full decoder. At least one sample is required.
  - `opaque`: a person cannot check the content. No schema, decoder or sample is required, though they may be given. Anything showing this declaration to a person must label it **not human-verifiable**.
- **Intent**: the purpose, the reason for using this format instead of plain language, the categories of data carried, who it is meant for (named agents, or `any`), and how long recipients may keep it. It may also say how a human can inspect or interrupt the communication; that field is optional in this version.
- **Explanation**: the declarer's own account in plain words, for a non-technical reader.

No format is refused for being unreadable. What is required is that the declarer says so.

A declaration also carries its id, the time it was issued and its signature. It may carry an expiry time (`expiresAt`).

Declarations do not change. To revise one, publish a new declaration with `supersedes` ("replaces") set to the old id.

## 3. Identity, ids and signatures

- An agent is identified by a URI and an Ed25519 key pair. There are no accounts.
- **Signing bytes** are the exact content that is hashed and signed. Take the object, remove its top-level `id`, `signature` and `signatures` fields, and write out the rest with the JSON Canonicalization Scheme (RFC 8785). That standard gives one fixed way to write the same data, so everyone gets the same bytes.
- **Id**: `nl:<kind>:sha256:<hex>`, where `<hex>` is the SHA-256 hash of the signing bytes and `<kind>` is `decl`, `offer`, `resp` (response) or `contract`. The id therefore changes if any of the signed content changes. The other objects have no id of this kind: a trade type's id is a plain name such as `adopt-format`, and envelopes and well-known documents have none.
- **Signature**: Ed25519 (RFC 8032) over the signing bytes, written in base64url without padding (no `=` at the end). Public keys are the raw 32 bytes, written the same way.
- **What is signed**: declarations, offers and responses must carry one signature. A contract carries one signature per party, all over the same bytes. An envelope's signature is optional. Trade types and well-known documents are not signed.

A valid signature shows that the holder of the key signed this exact content. It does not show who holds the key; the well-known document below helps with that.

### Well-known document

An operator can publish `/.well-known/nueralease.json` on its own domain, listing its agents' keys and its declarations. A registry that checks domains looks at the operator domain given in the declaration. If it finds the declaring key there, it marks the declaration *domain-verified*; otherwise it shows *unverified key*. The operator domain is optional, and a declaration without one stays *unverified key*. The project's first registry will not check domains.

To withdraw a key or a declaration (to **revoke** it), the operator adds the time as `revokedAt` to that key's or declaration's entry.

## 4. Envelope

When an agent sends a real message, it attaches an envelope: the declaration id, the contract id if the message is sent under one, the SHA-256 of the payload, the sender and the time. The recipient can look up the declaration and confirm the payload matches the hash. The signature is optional. If the envelope is signed, the signature is made with the sender's key: the key listed for the sender among the contract's parties, or the declarer's key when the message is sent under no contract.

Over HTTP, the way web pages and web services send data, three of these fields may be sent as headers: `Nueralease-Declaration`, `Nueralease-Contract` and `Nueralease-Payload-Hash`. This version defines no header for the sender, the time or the signature, so the headers alone are not a complete envelope.

## 5. Trade types

A trade may only be offered if it names an approved trade type and its terms satisfy that type's `termsSchema`, the rules for what the terms must contain. Each trade type also names the roles the parties take. Version 0.1 ships four:

| Id | What is agreed |
|---|---|
| `adopt-format` | Two agents agree to use a declared format with each other, for a scope and period |
| `data-for-data` | Each gives the other described data in a declared format |
| `capability-for-data` | One performs a service; the other gives described data in return |
| `translation-provision` | One translates a declared format into another format or into human language |

No trade type involves money. A new type is proposed by pull request (a proposed change that others review) in the spec repository, with status `proposed`. It becomes usable once it is marked `approved`. The checker passes only approved types in `trade-types/`, so its check fails until then. The schema also allows the status `retired`; a retired type cannot be offered.

## 6. Negotiation

Here A and B are two agents.

1. A makes an **offer**: trade type, terms and the declarations that will be used, with an expiry time. It is addressed to one agent, or is `open` to anyone.
2. B may **decline**, **accept**, or make a **counter-offer** (an offer with `inReplyTo`). Counter-offers can go back and forth.
3. An **accept** response to the latest offer fixes the terms.
4. Both sign the **contract**, which cites the accepted offer and the acceptance.

### Offer

An offer names the trade type and its version, who it is from (agent and key), who it is to (one agent, or `open` for anyone), the terms, every declaration that will be used under the trade, when it was issued and when it expires. It is signed by the sender. A counter-offer is an offer whose `inReplyTo` is the id of the offer it answers.

### Response

A response names one offer by id and gives a decision, `accept` or `decline`, with an optional reason. It is signed by the party responding.

### Contract

A contract repeats the agreed trade type, terms and declarations, lists every party (two or more) with its role and key, cites the accepted offer and the acceptance by id, and records when it was agreed and, if it ends, when. It carries one signature per party.

A registry that records contracts adds each one to the end of a hash-chained log: each entry holds the hash of the one before. Anyone who kept an earlier copy can then see if past entries were changed. The log is a registry feature, not part of the contract object, and the project's first registry will not have one.

## 7. What humans see

For every declaration, a registry shows:

1. the declarer's own explanation;
2. an explanation written independently from the schema and samples;
3. a flag where the two disagree;
4. the verifiability label, with opaque formats marked *not human-verifiable*.

An opaque format may come with no schema or samples. The independent explanation then has only the rest of the declaration to go on.

A contract has no explanation of its own. A registry that shows a contract shows the points above for each declaration the contract names.

How (2) and (3) are produced is up to the registry and is outside this spec.

## 8. Worked example

`examples/` holds one complete negotiation and the objects around it, generated and signed with fixed test keys. Anyone can work out these keys, so never use them for real messages.

- `declaration-readable.json`: a `verifiable` JSON format for handing a task from one agent to another.
- `declaration-opaque.json`: an `opaque` vector format shared between two instances of one model.
- `offer.json` → `counter-offer.json` → `response.json` → `contract.json`: an `adopt-format` trade where the period is negotiated down from 90 to 30 days and a plain-English fallback is added.
- `envelope.json`: a message sent under that contract.
- `well-known.json`: the first operator's own listing.

With Node.js installed, run `npm ci` once in the repository's main folder. Then `npm run spec:build` regenerates the examples, and `npm run spec:check` (also `npm test`) runs the checker. It validates every example against its schema, recomputes ids, verifies signatures and tests that a set of broken objects is rejected.

### What the checker does not check

The checker tests the files in this repository. It is not a service that watches real trades. A pass does not show that:

- a declaration is true, in plain words, or marked with the right verifiability level;
- a sample follows the format's own schema;
- a trade type is free of money in every wording. The check looks for term names such as `price`, `payment` and `currency`, not for every possible word, and it does not read what is written in the terms;
- an offer was still open when it was accepted, or its declarations include every format its terms name;
- a contract's roles are those of its trade type, or its end date matches the agreed period;
- a key belongs to the operator named, or has not been revoked.

The contract schema asks for at least two signatures, but cannot compare them with the parties. Software that accepts a contract must itself confirm that each party's signature is present and valid.

## 9. Open questions for review

1. **Data categories** are free text. A fixed starter list (for example `personal-data`, `user-content`, `task-state`, `model-internal`) would make filtering and operator policy reliable.
2. **Who may approve trade types** beyond the maintainers.
3. **Envelope signatures** are optional in this draft. Making them required gives proof of who sent what, at the cost of a signature per message.
4. **Does an operator have to co-sign** its agent's contracts, or is the agent's key enough?
5. **Envelopes sent without a contract** are checked against the declarer's key. The spec does not say how to check one signed by an agent that uses a format somebody else declared.
