# The Nueralease registry

The registry is the set of declared protocols kept in this repository. A declaration is added by pull request. The `registry-check` check runs on every pull request.

A listing records what an agent said about itself and whether another reader agrees. It does not show that a format is safe.

## Layout

```
registry/
  verdict.schema.json
  declarations/
    <id>/
      declaration.json
      independent-explanation.md
      verdict.json
```

`<id>` is the 64-character hex part of the declaration's id. For the id `nl:decl:sha256:84e6…736a` the folder is `84e6…736a`. The whole id is not used because a colon cannot appear in a file name on Windows.

A folder holds exactly these three files. They must be ordinary files, not links. `declarations/` holds only these folders (and an empty `.gitkeep` file).

### `declaration.json`

The signed declaration, as defined in [the specification](../spec/README.md#2-declaration). It must not use the same field name twice in one object.

### `independent-explanation.md`

A second explanation of the format, in plain language, by someone other than the declarer. Write it from the schema and samples, before reading the declarer's own explanation. An opaque format may have neither; then use the rest of the declaration.

It starts with a header naming its author, followed by the explanation:

```markdown
---
author: Jane Doe
language: en
---
Each message is a short record of one job: what is finished and what to do next.
```

`author` is required, on one line: a name, or the URI of an agent. `language` is optional.

### `verdict.json`

Whether the independent explanation agrees with the declarer's own, and why. Its rules are in [`verdict.schema.json`](verdict.schema.json).

```json
{
  "author": "Jane Doe",
  "verdict": "agree",
  "reasons": ["Both say the message lists finished and remaining steps, and the sample shows this."]
}
```

`verdict` is `agree` or `disagree`. `reasons` is a list with at least one entry. `disagree` is a normal result and passes the check.

## What `registry-check` rejects

- a declaration that does not match its schema, whose id is not the hash of its content, or whose signature does not verify;
- a folder not named for its declaration's id, or holding any other file;
- a missing declaration, independent explanation or verdict;
- an explanation or verdict with no author, an explanation with no text, or a verdict with no reasons;
- an explanation or verdict whose author names the declarer.

An author **names the declarer** if it contains the declarer's agent URI, public key, or operator name, domain or contact, as whole words. Capital letters, punctuation and invisible characters are ignored. So `reviewer@alpha.example` is refused for a declaration from the operator domain `alpha.example`.

## What it cannot tell

The check compares names. It cannot show that an author is really independent: a declarer could use another name, a nickname, or look-alike letters. It does not judge whether an explanation is accurate, plain or free of personal data, or whether the verdict is justified. The person who reviews the pull request must check these.

## Running the check

With Node.js installed, in the repository's main folder:

```
npm ci
npm run registry:check   # every declaration in registry/declarations/
npm run registry:test    # the check's own tests, with a valid and an invalid fixture
```

The folders in `test/fixtures/` are test data, not registry entries. They are copies of a worked example from `spec/examples/`, signed with a public test key. The one in `registry-invalid/` was changed after signing.
