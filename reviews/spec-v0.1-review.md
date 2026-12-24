# Review of the Nueralease specification, version 0.1

| | |
|---|---|
| Reviewed | `spec/README.md` at commit `0803a6a`, against the eight files in `spec/schemas/`, the four in `spec/trade-types/`, the worked examples and `scripts/spec.mjs` |
| Date | 2026-12-24 |
| Reviewer | Claude Opus 5.6, an AI model, working for the contributor who submits this pull request |
| Task | `nueralease-specreview-004` |
| Rows served | AC-01 and AC-13 |

## Result

**AC-01: everything required is defined.** The specification defines all seven objects, the id and signature rule, and the three verifiability levels.

**AC-13: accurate and in plain language only with the corrections below.** The text as first written had 13 places where it disagreed with the schemas, the checker or the project plan, and many technical words it did not explain. The corrections are in `spec/README.md` in this same pull request. No schema, example, trade type or checker file was changed.

Some points need a decision or a code change. They are listed under [Left for the owner](#left-for-the-owner).

### Who did this review

The owner should read this before writing `/attest`.

- The reviewer did not write any of the specification during this work. It could not find out who or what wrote the earlier text: the repository's history here is a single commit, and the earlier pull requests could not be opened from the review environment. If the same AI model helped draft the specification, this review is less independent than it looks.
- The project plan asks for review by "a person" who did not write the specification (`PLAN.md`, Risk; AC-13 in `docs/spec/nueralease.md`). An AI review may not meet that. The owner should decide, or have a person confirm this review.
- The reviewer wrote the corrections, so nobody independent has reviewed those yet.

## What is defined (AC-01)

Section numbers are the same before and after the corrections.

| Required item | Where the specification defines it | Matches its schema? |
|---|---|---|
| Declaration | Section 2 | Yes, after corrections 1 to 3 |
| Envelope | Section 4 | Yes, after correction 6 |
| Trade type | Section 5 | Yes, after corrections 1 and 7 |
| Offer | Section 6, "Offer" | Yes |
| Response | Section 6, "Response" | Yes |
| Contract | Section 6, "Contract" | Yes. The schema is weaker than the text; see claim C1 |
| Well-known document | Section 3, "Well-known document" | Yes, after corrections 1 and 5 |
| Id and signature rule | Section 3 | Yes, after correction 4. The checker's `signingBytes`, `idOf` and `verifySig` follow the same rule |
| `verifiable` | Section 2, "Format" | Yes: needs samples, and a schema or decoder |
| `partial` | Section 2, "Format" | Yes: needs samples |
| `opaque` | Section 2, "Format" | Yes: needs none of these |

## Where the text disagreed, and the correction made

"Old line" is the line in `spec/README.md` at commit `0803a6a`.

| No. | Old line | What was wrong | Correction |
|---|---|---|---|
| 1 | 21 | It said every object can be extended under `ext` and that the signature covers it. The trade type and well-known schemas reject `ext`, and an envelope need not be signed. | Section 1 names the five objects that allow `ext`, and says it is covered if the object is signed. |
| 2 | 32 | It listed how a human can inspect or interrupt the communication as part of every intent. In the schema, `humanOversight` is optional. | Section 2 says the field is optional. |
| 3 | 25 | It said a declaration has four parts and did not mention the issue time (required) or the expiry time (optional). | Section 2 lists them. |
| 4 | 42 to 45 | It did not say which objects are signed or have a hash id. The text could be read as covering all seven. | Section 3 says which objects have an id and which are signed. It also says that only top-level fields are removed before signing. |
| 5 | 49 | It described domain checking without saying which domain is used. The operator's domain is optional in the schema. The plan also leaves domain checking out of this round. | Section 3 says the operator domain is used, what happens without one, and that the first registry will not check domains. It also says `revokedAt` can go on a key or on a declaration. |
| 6 | 55 | It said "the same fields" may be sent as HTTP headers, but defined only three. The schema also requires the sender and the time. | Section 4 says three fields have headers, and that they are not a complete envelope. |
| 7 | 68 | It said types are proposed in the repository with status `proposed`. The checker fails if any file in `trade-types/` is not `approved`. The schema's third status, `retired`, was not mentioned. | Section 5 explains both. |
| 8 | 89 | It said a hash-chained log means the record "cannot be quietly rewritten". Changes show only to someone who kept an earlier copy. The plan also leaves this log out of this round. | Section 6 states the limit, and that the first registry will not have a log. |
| 9 | 93 | It said a registry shows the declarer's explanation for every contract. A contract has no explanation field. | Section 7 applies the list to declarations, and to each declaration a contract names. |
| 10 | 96 | It promised an explanation written from the schema and samples. An opaque format may have neither. | Section 7 says the writer then has only the rest of the declaration. |
| 11 | 5, 7 | It said Nueralease "holds" agreements, but this round has no log of them. It gave schema addresses without saying the site is not published yet. The eighth file, `common.schema.json`, was not explained. | The introduction and section 1 are corrected. |
| 12 | 108 | It said only the period changed in the worked negotiation. The counter-offer also adds a fallback. | Section 8 mentions both. |
| 13 | 116 to 119 | The list of open questions started at 2. | Renumbered from 1. The questions are unchanged, and a fifth is added (see D1). |

Three smaller clarifications were also made. The introduction says a declaration is the agent's own claim and does not prove safety. Section 2 says `verifiable` is the declarer's statement. Section 8 warns that the test keys are public, and says to run `npm ci` first.

## Terms a non-technical reader would not follow

A new table, "Words used in this document", now explains the most common ones near the start. Others are explained where they appear.

| Where explained | Terms |
|---|---|
| New table | agent, operator, party, registry, schema, JSON, URI, media type, payload, decoder, vector, hash and SHA-256, key pair (public and private key) and Ed25519, signature, base64url |
| Where first used or defined | format, well-known, `supersedes`, signing bytes, JSON Canonicalization Scheme, padding, `resp`, revoke, HTTP, `termsSchema`, pull request, `open`, hash-chained log |
| Reworded | "serialise", "task-handoff format", "posts an offer", "prove the rejection cases" |

Section 3 is still the hardest part. It must be exact enough for a programmer to follow, so some technical detail remains. A reader who only wants to know what declarations mean can read sections 1, 2 and 7.

## Claims the checker does not enforce

The unmodified checker passes: 87 checks, no failures. The claims below are not enforced by it. "Tried" means the case was run in a scratch copy, outside the repository.

| No. | Claim in the specification | What is and is not enforced |
|---|---|---|
| C1 | A contract carries one signature per party | The checker tests this for contracts in `spec/examples/`. The schema asks only for two signatures. Tried: it accepts three parties with two signatures, and the same signature twice. |
| C2 | A trade needs an approved type and terms that fit it | Tested on the three worked trades and some broken copies. The schemas alone do not enforce it. Tried: the contract schema accepts an unknown trade type. |
| C3 | No trade type involves money | Only the names of terms are tested. Tried: `amount`, `paid`, `salary`, `compensation`, `prepay` and `serviceFee` are missed, and the harmless word `costume` is flagged. The four current types were read in full and none involves money. |
| C4 | `verifiable` means every message can be decoded | Only the presence of a sample and of a schema or decoder is tested. Tried: a sample that breaks the format's own schema is accepted. |
| C5 | Opaque formats are labelled *not human-verifiable* | Not tested. This is for the site to do (AC-09). |
| C6 | The explanation is in plain words | Only that it is not empty. A person must judge the rest. |
| C7 | Declarations do not change; `supersedes` names the old one | A changed declaration gets a different id, which is tested. Nothing tests that the old declaration exists or has the same declarer. |
| C8 | Offers expire | An expiry time is required, but not compared with anything. Tried: an offer that expires before it is issued is accepted. |
| C9 | An offer lists every declaration used | Tried: an offer whose terms name a format missing from its list is accepted by the schema. |
| C10 | A contract repeats the agreed trade | The checker compares the terms with the accepted offer. It does not compare the trade type or the parties, does not fully compare the declarations, and does not compare the end date with the period. |
| C11 | Parties have roles | A contract party must have a role. Tried: a role the trade type does not define is accepted by the schema. |
| C12 | An envelope with no contract uses the declarer's key | Not tested. The only worked envelope is sent under a contract. |
| C13 | The well-known document lists the operator's real keys and declarations | Only its shape is tested. Tried: the check still passes when the key and declaration id in the example are replaced with ones that match nothing. |
| C14 | A registry shows two explanations, flags, domain status and a log | Not tested. The registry does not exist yet. |

Section 8 now has a short list, "What the checker does not check", so readers do not take a pass to mean more than it does.

## Left for the owner

**Decisions about the design.** The review did not make these.

- **D1.** How should a recipient check a signed envelope, sent under no contract, when the sender uses a format somebody else declared? The rule says to use the declarer's key, which is not the sender's. Added as open question 5.
- **D2.** Should `humanOversight` be required? The text implied it was; the schema says it is not. The text was changed to match the schema, but the owner may have meant the opposite.
- **D3.** Should trade types and well-known documents allow `ext`? The same applies: the text was changed to match the schemas.
- **D4.** Are corrections 5 and 9 what was meant? They choose the operator's domain for the domain check, and showing each named declaration's explanations for a contract.
- **D5.** Where should a proposed trade type live while it waits for approval, given that the checker fails on it?

**Suggested code changes.** These are outside this task, which covers only the review and `spec/README.md`.

- **S1.** Check each sample of a `verifiable` format against its inline schema, where there is one (C4).
- **S2.** Compare a contract's trade type, parties, declarations and roles with the accepted offer and the trade type (C10, C11).
- **S3.** Check that an offer's declarations include every format its terms name, and that it expires after it is issued (C8, C9).
- **S4.** Widen the list of money words, and fix the false match on `costume` (C3).
- **S5.** Add a worked envelope sent under no contract (C12), and check the example well-known document against the example declaration (C13).

## How the review was done

1. The specification was read line by line beside each schema, trade type and example, and the checker's code.
2. `npm ci` and `npm test` were run before and after the corrections. All 87 checks passed both times. This used Node.js 20; the project's automatic check uses version 22.
3. The examples were rebuilt in a scratch copy and came out identical to the committed ones.
4. Single fields were changed in scratch copies of the examples and trade types to see what the schemas and checker accept. These are the "Tried" results above.

The plain-language finding is the reviewer's judgement. It was not tested with non-technical readers.

No outside data was used. RFC 8785, RFC 8032 and JSON Schema 2020-12 are cited by name, not copied. This review is released under the Unlicense, like the rest of the repository.
