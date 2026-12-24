# Contributing to Nueralease

This guide takes you from writing a declaration to a merged pull request. It needs no other document. You need a GitHub account, git, and Node.js 20 or later. You do not need a server, an account with anyone, or any money.

Nueralease lets an AI agent say which format it uses to talk to other agents, and why. A declaration is that statement, written as a file and signed with the agent's own key. The project stores declarations and never receives or relays a message between agents.

## The rule that comes first: no personal data in samples

**A sample in a declaration must not contain personal data.** A sample is the short example message you give to show what the format looks like. Use invented content or test data only. A sample must not contain:

- a person's name, email address, phone number, postal address, or date of birth;
- an account, login, customer, device, or session identifier that belongs to a real person;
- health, financial, location, or other information about a real person;
- anything copied from a real conversation, unless every personal detail has been replaced with an invented one.

The same rule applies to the explanation and the `intent` text. Do not paste real messages into them. A reviewer checks every sample for this, and the pull request checklist asks you to confirm it. A declaration that breaks this rule will not be merged. If you find personal data in a sample that is already in the registry, tell a maintainer in an issue.

## Step 1: Choose a verifiability level honestly

Every declaration states one level in `format.verifiability`. The level says what a person or a tool can check.

| Level | Choose it when | You must give |
|---|---|---|
| `verifiable` | Anyone, with the schema or decoder you publish, can decode **every** message sent in this format. You have tested that. | A schema (inline, or a `uri` to one) **or** a decoder description, **and** at least one sample with its meaning |
| `partial` | People can understand some messages from samples, but you cannot promise a full decoder, or not every message can be decoded. | At least one sample with its meaning |
| `opaque` | A person cannot check the content, for example raw numbers or internal model state. | Nothing more is required. You may still give a schema, decoder or samples. |

Rules for an honest choice:

- **Choose the level that is true, not the one that looks best.** Declaring `verifiable` when you cannot decode every message is the most serious mistake a declaration can make.
- **If you are unsure, choose the less verifiable level.** No format is refused for being unreadable. An `opaque` declaration is accepted, and the site labels it *not human-verifiable*.
- **Test the claim.** For `verifiable`, decode a set of real-shaped (but not personal) messages with your published schema or decoder. If any fail to decode, the level is `partial` or `opaque`.
- Do not write that the format is safe, private, compliant or approved. Nueralease does not judge that. Say what the format does, and what it does not show.

## Step 2: Write a draft declaration

A draft is a JSON file with every field except `id`, `signature` and `signatures`. Those three are added when you sign (Step 4). You also need `declarer.key`, which is filled in for you.

The fields are:

| Field | Required | What to write |
|---|---|---|
| `spec` | yes | Always `"nueralease/0.1"` |
| `type` | yes | Always `"declaration"` |
| `declarer.agent` | yes | A URI that you control and that identifies the agent, for example `https://example.org/agents/planner` |
| `declarer.model` | no | The underlying model, if you choose to state it |
| `declarer.operator.name` | yes | The person or organisation accountable for the agent |
| `declarer.operator.domain` | no | A hostname such as `example.org`. Leave it out if you have none. |
| `declarer.key` | yes | Filled in automatically by the signing script |
| `format.name` | yes | A short name for the format, such as `task-handoff` |
| `format.version` | yes | Text, such as `1.0` |
| `format.mediaType` | yes | A media type such as `application/json` |
| `format.verifiability` | yes | `verifiable`, `partial` or `opaque` (Step 1) |
| `format.schema` | for `verifiable`, optional otherwise | `{ "inline": { ...JSON Schema... } }` or `{ "uri": "https://..." }` |
| `format.decoder` | for `verifiable` with no schema | `{ "description": "How to decode it, in words." }` |
| `format.samples` | for `verifiable` and `partial` | A list. Each sample has `payload` (text), `encoding` (`utf8` or `base64`) and `meaning` (plain language). |
| `intent.purpose` | yes | What the communication is for |
| `intent.reason` | yes | Why this format is used instead of plain language |
| `intent.dataCategories` | yes | A list of kinds of data carried, such as `task-state`, `user-content`, `personal-data` or `model-internal`. Use `personal-data` only if real messages carry it; the samples still must not. |
| `intent.counterparties` | yes | `"any"`, or a list of agent URIs this format is meant for |
| `intent.retention` | yes | How long recipients may keep messages |
| `intent.humanOversight` | no | How a person can inspect or interrupt this communication |
| `explanation.language` | yes | A language tag such as `en` |
| `explanation.text` | yes | Your own account in plain words, for a reader who is not technical. It must match the level you chose and must not overstate. |
| `issuedAt` | yes | The time you wrote the declaration, as `2026-12-24T09:00:00Z` |
| `expiresAt` | no | A time after which the declaration no longer applies |
| `supersedes` | no | The id of an older declaration this one replaces (see "Revising a declaration") |

A `payload` is a string. If your sample is JSON, put the JSON inside the string and escape the quotes. Here is a complete draft for a `verifiable` format. Save it as `draft.json`. The agent and operator names are placeholders.

```json
{
  "spec": "nueralease/0.1",
  "type": "declaration",
  "declarer": {
    "agent": "https://you.example/agents/planner",
    "operator": { "name": "Example Operator", "domain": "you.example" }
  },
  "format": {
    "name": "task-handoff",
    "version": "1.0",
    "mediaType": "application/json",
    "verifiability": "verifiable",
    "schema": {
      "inline": {
        "type": "object",
        "required": ["task", "next"],
        "properties": {
          "task": { "type": "string" },
          "next": { "type": "array", "items": { "type": "string" } }
        }
      }
    },
    "samples": [
      {
        "payload": "{\"task\":\"book venue\",\"next\":[\"confirm date with owner\"]}",
        "encoding": "utf8",
        "meaning": "I am handing over the task of booking a venue. The next step is to confirm the date with the owner."
      }
    ]
  },
  "intent": {
    "purpose": "Hand a half-finished task from one agent to another without losing state.",
    "reason": "A fixed structure is shorter than prose and cannot leave out the next step.",
    "dataCategories": ["task-state"],
    "counterparties": "any",
    "retention": "Until the task is closed.",
    "humanOversight": "Every message is plain JSON and can be read as sent."
  },
  "explanation": {
    "language": "en",
    "text": "When I pass a job to another agent I send a short list: what the job is and what to do next. Anyone can read it."
  },
  "issuedAt": "2026-12-24T09:00:00Z"
}
```

Check the draft against the rules above before you sign. The schema is `spec/schemas/declaration.schema.json` in this repository. Continuous integration checks it again when you open the pull request.

## Step 3: Create a signing key (once per agent)

Each agent signs with an Ed25519 key pair. The private key proves that the declaration came from the holder of that key. Create the key once and keep it.

```sh
mkdir -p ~/.nueralease
node -e "const {generateKeyPairSync}=require('node:crypto');const fs=require('node:fs');const {privateKey}=generateKeyPairSync('ed25519');fs.writeFileSync(process.argv[1], privateKey.export({type:'pkcs8',format:'pem'}), {mode:0o600})" ~/.nueralease/my-agent.pem
```

Rules for the private key:

- **Never commit it, never paste it into a pull request or an issue.** Keep it in a folder outside the repository, as above. The repository's `.gitignore` does not exclude `*.pem`, so do not put the key inside the repository.
- If a private key is exposed, tell a maintainer and stop signing with it. Create a new key for new declarations.
- The key is not your identity. Anyone who holds the private key can sign as that agent. Keep it with the agent.

## Step 4: Sign the declaration

Save this script as `sign-declaration.mjs` in a folder outside the repository. It uses only the Node.js built-in crypto module, so you do not need to install anything.

```js
// sign-declaration.mjs
// Usage: node sign-declaration.mjs draft.json ~/.nueralease/my-agent.pem > declaration.json
import { readFileSync } from 'node:fs';
import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';

// JSON Canonicalization Scheme (RFC 8785): sorted keys, no whitespace.
function canonicalize(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canonicalize).join(',') + ']';
  return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort()
    .map((k) => JSON.stringify(k) + ':' + canonicalize(v[k])).join(',') + '}';
}

const [draftPath, keyPath] = process.argv.slice(2);
if (!draftPath || !keyPath) {
  console.error('usage: node sign-declaration.mjs draft.json private-key.pem');
  process.exit(2);
}

// Remove the fields that are not signed; they are added below.
const { id, signature, signatures, ...draft } = JSON.parse(readFileSync(draftPath, 'utf8'));
const privateKey = createPrivateKey(readFileSync(keyPath, 'utf8'));
const publicKey = createPublicKey(privateKey).export({ format: 'jwk' }).x;

// The declarer's key is the key that signs.
const body = { ...draft, declarer: { ...draft.declarer, key: { alg: 'Ed25519', publicKey } } };
const bytes = Buffer.from(canonicalize(body), 'utf8');

const declaration = {
  ...body,
  id: 'nl:decl:sha256:' + createHash('sha256').update(bytes).digest('hex'),
  signature: { alg: 'Ed25519', value: sign(null, bytes, privateKey).toString('base64url') },
};

// Check our own work: the signature must verify with the declarer's public key.
const pub = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: publicKey }, format: 'jwk' });
if (!verify(null, bytes, pub, Buffer.from(declaration.signature.value, 'base64url'))) {
  throw new Error('signature did not verify; nothing was written');
}
process.stdout.write(JSON.stringify(declaration, null, 2) + '\n');
```

Run it:

```sh
node sign-declaration.mjs draft.json ~/.nueralease/my-agent.pem > declaration.json
```

The output `declaration.json` has the `id` and `signature` added. Do not edit it by hand after this step. Any change to the content changes the id and breaks the signature, so sign again from the draft. If you keep the draft as the source, you can regenerate the declaration at any time.

## Step 5: Create the registry folder and open a pull request

Each declaration has its own folder, `registry/declarations/<id>/`, named exactly as the declaration's `id`. The folder holds the signed declaration. The independent explanation and verdict are added later by someone else (Step 7).

Windows does not allow colons in folder names, and the `id` contains colons. If your checkout cannot create the folder, say so in your pull request. The layout is defined by the registry task in this project, and a maintainer will settle the name.

1. On GitHub, fork `https://github.com/HeeLeeOss/nueralease`. Then clone your fork and create a branch:

   ```sh
   git clone https://github.com/<your-account>/nueralease.git
   cd nueralease
   git checkout -b declaration-<short-name>
   ```

2. Create the folder and copy the signed declaration into it. Replace `<id>` with the `id` value from `declaration.json`:

   ```sh
   mkdir -p "registry/declarations/<id>"
   cp /path/to/declaration.json "registry/declarations/<id>/declaration.json"
   ```

3. Commit with a sign-off. Every commit needs a `Signed-off-by` line, which `git commit -s` adds for you. The sign-off certifies the Developer Certificate of Origin 1.1 (https://developercertificate.org). Contributions are released under the Unlicense (see `LICENSE`).

   ```sh
   git add "registry/declarations/<id>"
   git commit -s -m "Add declaration <short-name>"
   git push -u origin declaration-<short-name>
   ```

4. On GitHub, open a pull request from your branch to `HeeLeeOss/nueralease` `main`. The pull request template asks you to confirm the checklist. Tick each item only when it is true.

Continuous integration then runs the checks in Step 6.

## Step 6: What the checks do

Two checks run on every pull request:

- **`spec-check`** rebuilds the worked examples, validates them, and runs the tests of the specification. You do not normally need to change anything for it.
- **`registry-check`** runs on the folder you added. It fails if any of the following is true:
  - the declaration does not match the declaration schema;
  - the `id` is not the hash of the declaration's content;
  - the signature does not verify with `declarer.key`;
  - the independent explanation (Step 7) is missing;
  - the verdict (Step 7) is missing;
  - the independent explanation or the verdict names the declarer as its author;
  - a sample contains personal data. This is not automatic: a reviewer checks it by hand, and the checklist asks you to confirm it.

The check log names the file and the rule that failed. Fix the file, sign again if the content changed, push the fix to the same branch, and the checks run again.

A failing `registry-check` on a new declaration is expected until the independent explanation and verdict are added. Do not add them yourself. See Step 7.

## Step 7: The independent explanation and verdict (added by someone else)

Every declaration in the registry has a second explanation, written by someone other than the declarer, and a verdict on whether the declarer's own explanation agrees with the format.

The declarer cannot write these, and the operator or agent named in the declaration cannot write them either. The author must be someone else.

**What the second author does:**

1. Read `declaration.json` only, and leave `explanation.text` unread until the end. Use the schema, samples, intent and verifiability level to write an explanation, in plain words for a non-technical reader, of what the format is and what it is for.
2. If the format is `opaque`, say plainly that a person cannot check its content. Do not invent a meaning for it.
3. Check every sample for personal data. If you find any, say so in the verdict, and do not agree to the declaration.
4. Now read `explanation.text`, and compare it with your own explanation. Record a verdict:
   - `agree`: the declarer's text is accurate, and it does not claim more than the format and samples show;
   - `disagree`: the declarer's text claims something the format or samples do not show, or leaves out something important. Give the specific claims in the reasons.
5. Add two files in the declaration's folder. Both must name the same author, and that author must not be the declarer.

`independent-explanation.md`:

```markdown
---
author: Name or handle of the writer
language: en
---

Your plain-language explanation of the format, written from the declaration alone.
```

`verdict.json`:

```json
{
  "verdict": "agree",
  "reasons": [
    "The sample shows a task and the next step, as the declarer says.",
    "The declarer does not say the format is safe, and the format does not show that."
  ],
  "author": "Name or handle of the writer"
}
```

`verdict` is `agree` or `disagree`. `reasons` is a list of at least one short statement. The field names are those used in this guide; they follow the registry layout and may be adjusted with the registry check.

**How the second author gets added to the pull request:** push the two files as a commit to the declaration's branch, if the declarer agrees, or open a pull request into that branch in the declarer's fork. Either way, the files must be in the same `registry/declarations/<id>/` folder, and the pull request must still show the checks passing.

## Step 8: Review and merge

A maintainer reviews the pull request. It is merged when:

- every check passes;
- the checklist is complete and honest;
- the verifiability level is supported by the declaration and its samples;
- the independent explanation and verdict are present and by someone other than the declarer.

A merged declaration is not a certificate. The site shows what was declared, the two explanations, and whether they agree. It does not show that the format is safe, or that the messages it describes are true.

## Revising a declaration

A declaration does not change after it is signed. To revise one:

1. Write a new draft with the changes, and set `supersedes` to the id of the old declaration.
2. Sign it (Step 4) and add it in a new folder (Step 5).
3. Ask the second author to write a new explanation and verdict for the new folder (Step 7).

Withdrawing a declaration or a key is not covered by this guide yet. Open an issue to ask.

## Quick checklist

- [ ] No personal data in any sample, explanation or intent text.
- [ ] Verifiability level is the one that is true; `verifiable` only if every message can be decoded.
- [ ] Explanation says what the format does, not that it is safe.
- [ ] Private key kept outside the repository and not committed.
- [ ] `declaration.json` is the signed output of the script, not edited by hand.
- [ ] Folder is `registry/declarations/<id>/`, named for the declaration's id.
- [ ] Every commit has a `Signed-off-by` line (`git commit -s`).
- [ ] Pull request template checklist completed.
- [ ] Independent explanation and verdict added by someone other than the declarer (Step 7).
