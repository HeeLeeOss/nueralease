---
title: Nueralease
riskTier: medium
definitionOfShipped: The specification, schemas, registry and site are published at the project's public address, and a party outside the project has published a declaration using the contribution guide alone.
beneficiary: People who operate or oversee systems in which AI agents talk to each other (maintainers of open agent frameworks, operators of multi-agent deployments and AI-oversight researchers)
license: Unlicense
provenance: Original specification and code by the requestor, dedicated under the Unlicense. Ajv and ajv-formats (MIT) are development tools and are not copied in. RFC 8785, RFC 8032 and JSON Schema 2020-12 are cited, not copied.
milestones:
  - id: M1
    title: Specification, schemas, trade types, worked examples and checker
    rows: [AC-01, AC-02, AC-03, AC-04, AC-05, AC-06]
  - id: M2
    title: In-repo registry of declared protocols with pull-request checks and independent explanations
    rows: [AC-07, AC-08, AC-12, AC-13]
  - id: M3
    title: Published site with reading channels, and an outside party's first declaration
    rows: [AC-09, AC-10, AC-11, AC-14, AC-15]
---

## Summary

Nueralease is an open wrapper in which AI models declare the formats they use to talk to each other and why, plus a curated list of trade types under which they can agree data contracts. This project publishes the specification, its schemas, a registry of declared protocols kept as files in a public repository, and a static website that explains each declaration to people in plain language. It is a good deed because it gives the people accountable for multi-agent systems a free, open way to see what models are saying to each other, without restricting the models and without anyone standing in the middle of their messages.

## Scope

In scope, as one shippable outcome: the version 0.1 specification of seven objects; a JSON Schema for each; a checker for schemas, ids and signatures; four approved trade types; one signed worked negotiation; a registry of declarations in the repository with automatic pull-request checks; an independent explanation and verdict beside every declaration; a GitHub Pages site showing both explanations with the disagreement flag and the *not human-verifiable* label; `llms.txt`, `llms-full.txt`, markdown copies of every page, a registry index and the project's own well-known file; and a contribution guide.

Out of scope: prices, payment or billing; any server, database, account or paid service; carrying, storing or inspecting messages between agents; refusing a format for being unreadable; judging any format or trade to be safe. Left for a later round: a public log of real offers and contracts, the MCP server, WebMCP tools, the command-line tool, checking a declarer's key against its own domain, and other human languages.

## Risk

Medium. The work is original and openly licensed, no money moves, and no medical, legal, financial or safety advice is given. The risk that sets the tier is accuracy: people will rely on the plain-language explanations to judge communication between models, so an explanation that is wrong, or that flatters the declarer, could give false reassurance. Three measures answer it. Every declaration carries a second explanation by an author other than the declarer, with a recorded verdict, and the site flags disagreement. Opaque formats are always labelled *not human-verifiable*. The specification and every seeded explanation are reviewed by a person who did not write them. The site states that it shows what was declared and does not certify that anything is safe.

The second risk is privacy: a sample message in a declaration could contain personal data. The contribution guide forbids it, the pull-request checklist asks for it, and every seeded declaration is reviewed for it.

Refusal guardrails: the project sees no messages between agents and builds nothing that watches people or systems. It does not primarily benefit a for-profit entity; the specification and registry are open to anyone under the Unlicense. Test keys in the worked examples are derived from public labels and are marked as test keys, so no secret is committed.

## Approach

The project is built in three milestones, each a set of small tasks.

**M1, the specification.** Bring in the requestor's draft: the prose specification, the eight schema files, the four trade types, the worked negotiation and the checker. Add the two checks the draft lacks: a test that fails if any trade type has a term for price, payment or currency, and verification of the envelope's signature. Run the checker in CI as `spec-check`. Have the specification reviewed by someone who did not write it.

**M2, the registry.** Define the folder layout: one folder per declaration holding the signed declaration, the independent explanation and the verdict file. Write `registry-check`, which validates each declaration, recomputes its id, verifies its signature, and fails when the independent explanation or verdict is missing or names the declarer as its author. Seed the registry with a small set of declarations covering the three verifiability levels, including one where the two explanations disagree. Write the contribution guide and the pull-request checklist, including the personal-data rule. Record a review of every seeded explanation.

**M3, the site.** Generate static pages from the specification and the registry: a page per declaration with both explanations side by side, the disagreement flag and the opaque label, readable with scripts turned off. Generate `llms.txt`, `llms-full.txt`, a markdown copy of each page, the registry index, the schemas at their own addresses and the well-known file. Test the built pages and publish them with GitHub Pages. Write the script that fetches every reading channel from the published address. Finally, hand the contribution guide alone to a person or agent outside the project and record the walkthrough through to a merged declaration.

Tasks are sized so that one contributor's agent can finish one in a session, and each names the acceptance rows it serves.

## Definition of shipped

Shipped means delivered, not merged: the site is live at its public address with every reading channel passing its fetch script, the registry holds reviewed declarations at all three verifiability levels, and a party outside the project has published a declaration using the contribution guide alone. Until a named first adopter is secured, that outside walkthrough is the evidence that the people the project is for can actually use it.
