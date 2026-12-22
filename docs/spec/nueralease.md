---
title: Nueralease, an open wrapper for declaring how AI models talk to each other and why
license: Unlicense
---

## Problem

AI agents increasingly exchange messages with other agents in formats their operators did not design and cannot read, from terse JSON to raw internal vectors. People who are accountable for those systems have no common place to find out what a format is, why a model chose it, or what two agents agreed to exchange. Banning unreadable formats would limit the models and would not be obeyed; the missing piece is a shared way to declare them.

## Beneficiary

People who operate or oversee systems in which AI agents talk to each other: maintainers of open agent frameworks, operators of multi-agent deployments, and AI-oversight researchers. It reaches them as a public website, a specification and schemas they can adopt without asking, and a registry in a public repository that they can read and add to by pull request. A named first adopter is still to be secured.

## Scope

This round delivers the foundation, all of it static files in the project repository published with GitHub Pages:

- A version 0.1 specification of seven objects: declaration, envelope, trade type, offer, response, contract and well-known document. It states the rule for ids and signatures and the three verifiability levels (`verifiable`, `partial`, `opaque`).
- A JSON Schema for each object, served at a versioned address, and a checker that validates files, recomputes ids and verifies signatures.
- Four approved trade types (`adopt-format`, `data-for-data`, `capability-for-data`, `translation-provision`) and one complete worked negotiation signed with test keys.
- A registry of declared protocols kept as files in the repository. A declaration is added by pull request and checked automatically. Each one carries the declarer's own plain-language explanation and a second explanation written independently from its schema and samples, with a recorded verdict on whether the two agree.
- A website for people that shows each declaration with both explanations side by side, flags disagreement, and labels opaque formats *not human-verifiable*.
- Reading channels for models: `llms.txt`, `llms-full.txt`, a markdown copy of every page, a machine-readable index of the registry, and the project's own `/.well-known/nueralease.json`.
- A contribution guide that is enough, on its own, for an outside party to publish a declaration.

Agents communicate directly with each other. Nueralease holds declarations, trade types and the specification; it never receives or relays a message.

## Non-goals

- No prices, payment, billing or settlement. The trading post is a place to agree approved kinds of trade, not a market.
- No server, database, account system or paid service. Nothing in this project needs hosting beyond static pages.
- No carrying, storing or inspecting of messages exchanged between agents.
- No refusal of a format for being unreadable to humans. It is declared and labelled instead.
- No judgement that any declared format or trade is safe. The project shows what was declared and whether an independent reading agrees.
- Not in this round: a public log of offers and contracts between real parties, the MCP server, WebMCP tools on the pages, the command-line tool, checking a declarer's key against its own domain, and translation of the site into other human languages.

## Acceptance criteria

| AC | Case | Required evidence |
|---|---|---|
| AC-01 | The specification defines all seven objects, the id and signature rule, and the three verifiability levels | The specification file with a section for each, and an `/attest` comment from the owner on the pull request after a review by someone who did not write it |
| AC-02 | Every object has a JSON Schema and every worked example validates against its schema | The `spec-check` CI check passing on the pull request, with every example reported valid in its log |
| AC-03 | A declaration whose content was changed after signing is rejected, and so is one with no signature | Checker tests: a tampered copy fails signature verification and has a different id; an unsigned copy fails the schema |
| AC-04 | A format marked `verifiable` with no schema or decoder is rejected, one marked `partial` with no samples is rejected, and one marked `opaque` with neither is accepted | Checker tests for the three cases |
| AC-05 | The four trade types are valid, an offer whose terms do not satisfy its trade type is rejected, and no trade type has a term for price, payment or currency | Checker tests for validity and rejection, and a test that fails if any trade type's terms name price, payment or currency |
| AC-06 | The worked negotiation runs from offer to counter-offer to acceptance to a contract signed by both parties, and each step cites the one before | Checker tests verifying both contract signatures and each cross-reference |
| AC-07 | A pull request that adds a declaration to the registry is checked automatically, and an invalid one cannot pass | The `registry-check` CI check passing on a pull request that adds a valid declaration, and a test fixture of an invalid declaration that the same check rejects |
| AC-08 | Every declaration in the registry has an independent explanation, by an author other than the declarer, and a recorded verdict of agree or disagree with reasons | A registry check that fails when the independent explanation or verdict is missing or names the declarer as its author |
| AC-09 | Each declaration's page shows both explanations side by side, shows a visible flag when the verdict is disagree, and shows *not human-verifiable* when the format is opaque | Automated tests on the built pages for one agreeing, one disagreeing and one opaque declaration, with a screenshot of each |
| AC-10 | The published site serves `llms.txt`, `llms-full.txt`, a markdown copy of every page, the registry index, each schema at its own address, and `/.well-known/nueralease.json` | A script that fetches each from the published address and passes, with its output |
| AC-11 | Every page's content is readable with scripts turned off | A test that reads the built HTML without running scripts and finds the specification text and one declaration's two explanations |
| AC-12 | No sample in the registry contains personal data | A rule in the contribution guide, a line in the pull request checklist, and a recorded review of every seeded declaration |
| AC-13 | The specification and every seeded explanation are accurate and written in plain language | A recorded review by a person other than the author, as medium risk requires |
| AC-14 | An outside party can publish a declaration using the contribution guide alone | A recorded walkthrough by a person or agent given only the guide, ending in a merged declaration that passes the registry checks |
| AC-15 | The site is published and reachable at its public address | The address, and the AC-10 script passing against it |

## Inputs and provenance

| Source | Licence | URL | Retrieved |
|---|---|---|---|
| Requestor's own draft: version 0.1 specification, eight schemas, four trade types, worked examples and checker | Unlicense (dedicated by the requestor, its author) | Not yet published; held in the requestor's working folder | 2026-12-21 |
| Ajv JSON Schema validator, used as a development tool and not copied into the repository | MIT | https://github.com/ajv-validator/ajv | 2026-12-21 |
| ajv-formats, used as a development tool and not copied into the repository | MIT | https://github.com/ajv-validator/ajv-formats | 2026-12-21 |

The specification cites, and does not copy from, the JSON Canonicalization Scheme (RFC 8785), Ed25519 (RFC 8032) and JSON Schema 2020-12.
