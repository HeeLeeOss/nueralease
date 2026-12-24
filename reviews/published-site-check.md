# Published site check

| | |
|---|---|
| Task | `nueralease-publish-011` |
| Date | 2026-12-24 |
| Public address | `https://heeleeoss.github.io/nueralease/` (`SITE` in `scripts/channels.mjs` and `scripts/published-site-check.mjs`) |
| Script | `scripts/published-site-check.mjs`, run as `node scripts/published-site-check.mjs` |
| Workflow | `.github/workflows/pages.yml` |
| Rows served | AC-10 and AC-15 |

## Status

**Verified at the public address on 2026-12-24, after the merge.** The first deployment from `main` (commit `4c1a26e`, workflow run 51669397872) passed its `build`, `deploy` and `verify` jobs, and `verify` reported 14 of 14 checks. The script was then run again by hand against the public address from a fresh clone of `main`; that output is in [Verified at the public address](#verified-at-the-public-address). What follows under *What was run* is the record from before the deployment, kept as written.

## What was run

### 1. The script against a local copy of the build (passes)

`npm run site:build` wrote `_site/`. It was served at `http://127.0.0.1:8787/nueralease/` and checked with:

```
node scripts/published-site-check.mjs http://127.0.0.1:8787/nueralease/
```

```
Published site check for http://127.0.0.1:8787/nueralease/

PASS llms.txt
     http://127.0.0.1:8787/nueralease/llms.txt
     HTTP 200, 2716 bytes, title, sections and links present
PASS llms-full.txt
     http://127.0.0.1:8787/nueralease/llms-full.txt
     HTTP 200, 41105 bytes, 6 markdown copies included
PASS markdown copy (home page)
     http://127.0.0.1:8787/nueralease/index.html.md
     HTTP 200, 3073 bytes, title and statement present
PASS registry index
     http://127.0.0.1:8787/nueralease/index.json
     HTTP 200, 2658 bytes, 4 declarations
PASS schema common.schema.json
     http://127.0.0.1:8787/nueralease/spec/v0.1/common.schema.json
     HTTP 200, 2437 bytes, same as the schema in this checkout
PASS schema contract.schema.json
     http://127.0.0.1:8787/nueralease/spec/v0.1/contract.schema.json
     HTTP 200, 2095 bytes, same as the schema in this checkout
PASS schema declaration.schema.json
     http://127.0.0.1:8787/nueralease/spec/v0.1/declaration.schema.json
     HTTP 200, 5367 bytes, same as the schema in this checkout
PASS schema envelope.schema.json
     http://127.0.0.1:8787/nueralease/spec/v0.1/envelope.schema.json
     HTTP 200, 1018 bytes, same as the schema in this checkout
PASS schema offer.schema.json
     http://127.0.0.1:8787/nueralease/spec/v0.1/offer.schema.json
     HTTP 200, 1740 bytes, same as the schema in this checkout
PASS schema response.schema.json
     http://127.0.0.1:8787/nueralease/spec/v0.1/response.schema.json
     HTTP 200, 968 bytes, same as the schema in this checkout
PASS schema trade-type.schema.json
     http://127.0.0.1:8787/nueralease/spec/v0.1/trade-type.schema.json
     HTTP 200, 1142 bytes, same as the schema in this checkout
PASS schema well-known.schema.json
     http://127.0.0.1:8787/nueralease/spec/v0.1/well-known.schema.json
     HTTP 200, 1478 bytes, same as the schema in this checkout
PASS well-known document
     http://127.0.0.1:8787/nueralease/.well-known/nueralease.json
     HTTP 200, 210 bytes, spec, type, operator, keys and declarations present
PASS declaration page nl:decl:sha2
     http://127.0.0.1:8787/nueralease/declarations/4c07e98bd39f809d105b8f62305449fd41d9ccb6b3377b586d10eb8a0a02f7db/index.html
     HTTP 200, 8860 bytes, both explanations and the statement present

14 of 14 checks passed for http://127.0.0.1:8787/nueralease/
```

### 2. The script against a broken copy (fails, as it should)

The same build with `llms-full.txt` removed and `.well-known/nueralease.json` replaced by `{"spec":` was checked the same way. The script exited with status 1:

```
FAIL llms-full.txt
     HTTP 404
FAIL well-known document
     not valid JSON: Unexpected end of JSON input

12 of 14 checks passed
```

### 3. The script against the public address (not passed)

```
node scripts/published-site-check.mjs
```

From the sandbox, Node's `fetch` could not resolve `heeleeoss.github.io` (`getaddrinfo ENOTFOUND`). A plain `curl` through the sandbox proxy returned HTTP 403 with the body `Approval required for heeleeoss.github.io:443`, which means the sandbox's network policy is waiting on an approval from the host. Nothing was published or confirmed to be published at the address, so this run cannot pass from here.

## Verified at the public address

Run on 2026-12-24 from a fresh clone of `main` at commit `4c1a26e`, with no arguments, so against `https://heeleeoss.github.io/nueralease/`:

```
node scripts/published-site-check.mjs
```

```
Published site check for https://heeleeoss.github.io/nueralease/

PASS llms.txt
     https://heeleeoss.github.io/nueralease/llms.txt
     HTTP 200, 2716 bytes, title, sections and links present
PASS llms-full.txt
     https://heeleeoss.github.io/nueralease/llms-full.txt
     HTTP 200, 41105 bytes, 6 markdown copies included
PASS markdown copy (home page)
     https://heeleeoss.github.io/nueralease/index.html.md
     HTTP 200, 3073 bytes, title and statement present
PASS registry index
     https://heeleeoss.github.io/nueralease/index.json
     HTTP 200, 2658 bytes, 4 declarations
PASS schema common.schema.json
     https://heeleeoss.github.io/nueralease/spec/v0.1/common.schema.json
     HTTP 200, 2437 bytes, same as the schema in this checkout
PASS schema contract.schema.json
     https://heeleeoss.github.io/nueralease/spec/v0.1/contract.schema.json
     HTTP 200, 2095 bytes, same as the schema in this checkout
PASS schema declaration.schema.json
     https://heeleeoss.github.io/nueralease/spec/v0.1/declaration.schema.json
     HTTP 200, 5367 bytes, same as the schema in this checkout
PASS schema envelope.schema.json
     https://heeleeoss.github.io/nueralease/spec/v0.1/envelope.schema.json
     HTTP 200, 1018 bytes, same as the schema in this checkout
PASS schema offer.schema.json
     https://heeleeoss.github.io/nueralease/spec/v0.1/offer.schema.json
     HTTP 200, 1740 bytes, same as the schema in this checkout
PASS schema response.schema.json
     https://heeleeoss.github.io/nueralease/spec/v0.1/response.schema.json
     HTTP 200, 968 bytes, same as the schema in this checkout
PASS schema trade-type.schema.json
     https://heeleeoss.github.io/nueralease/spec/v0.1/trade-type.schema.json
     HTTP 200, 1142 bytes, same as the schema in this checkout
PASS schema well-known.schema.json
     https://heeleeoss.github.io/nueralease/spec/v0.1/well-known.schema.json
     HTTP 200, 1478 bytes, same as the schema in this checkout
PASS well-known document
     https://heeleeoss.github.io/nueralease/.well-known/nueralease.json
     HTTP 200, 210 bytes, spec, type, operator, keys and declarations present
PASS declaration page nl:decl:sha2
     https://heeleeoss.github.io/nueralease/declarations/4c07e98bd39f809d105b8f62305449fd41d9ccb6b3377b586d10eb8a0a02f7db/index.html
     HTTP 200, 8860 bytes, both explanations and the statement present

14 of 14 checks passed for https://heeleeoss.github.io/nueralease/
```

Exit code 0.

**One thing found while doing this.** The script compares each published schema with the copy in the checkout, byte for byte. On a Windows checkout that converts line endings, the eight schema checks failed (6 of 14) although the published files were identical to the files in git. `.gitattributes` now keeps `spec/schemas/*.json` with LF endings on every machine, so the comparison means the same thing everywhere. The run above is from a clone made without line-ending conversion.

## Acceptance criteria

- **AC-10** (`scripts/published-site-check.mjs`, `.github/workflows/pages.yml`): the script fetches `llms.txt`, `llms-full.txt`, a markdown copy (`index.html.md`), the registry index (`index.json`), each of the eight schemas, `.well-known/nueralease.json`, and one declaration page. It fails on any missing response, any non-200 status, any malformed JSON or structure, and any schema that differs from the one in this checkout. Passes against the local copy (section 1). **Not yet passed from the public address.**
- **AC-15**: the address is recorded above. The workflow's `verify` job runs the script after each deployment to `main`. Confirmed on 2026-12-24: see [Verified at the public address](#verified-at-the-public-address).
- **Checks**: `npm test` passes (21 site tests, 10 spec tests, 4 registry declarations, 0 failed). The commit carries a `Signed-off-by` line (see the pull request).

## Done by the maintainer on 2026-12-24 (was: still to do)

1. In the repository settings, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Without this, `deploy` fails.
2. Merge the pull request. The `pages` workflow then builds, tests and deploys the site, and the `verify` job runs the script against `https://heeleeoss.github.io/nueralease/`.
3. Paste the output of that `verify` job into this file, replacing the local output above as the record for AC-10 and AC-15, and set the status to passed.

## Provenance

The script and the workflow were written for this repository. The site's contents come from `spec/`, `registry/` and `site/`, under the Unlicense (`LICENSE`).
