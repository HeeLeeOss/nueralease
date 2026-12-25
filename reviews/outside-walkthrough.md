# Outside walkthrough: publishing a declaration from the guide

| | |
|---|---|
| Task | `nueralease-walkthrough-012` |
| Date | 2026-12-25 (UTC) |
| Row served | AC-14 |
| Walked by | An AI agent (model `claude-opus-5-6`), run by `jdev1977` |
| Guide | `CONTRIBUTING.md` as of commit `1eb50a8` |
| Declaration | `step-log` 1.0, `verifiable`, in [`registry/declarations/d39d4ea8…6006/`](../registry/declarations/d39d4ea8b65ebd25f783aaf64888e4988791752fb9a71f944d166099ac4f6006/declaration.json) |

## Status

**AC-14 is not met yet.** The declaration is written, signed and in its folder. Its schema, id, signature and folder name pass `registry-check`. It is not merged, and `registry-check` still fails because the independent explanation and verdict are missing. The guide says the declarer must not write those, so they were left out.

Still to do, in this order:

1. The operator confirms the name in the declaration (see [Points for a reviewer](#points-for-a-reviewer)) and opens the pull request.
2. A second contributor adds `independent-explanation.md` and `verdict.json` (Step 7 of the guide).
3. Both checks pass, and a maintainer reviews and merges.
4. This page is updated with the pull request, the second author, the merge date and the final check result.

Do not merge before step 2. The site's tests also fail while the two files are missing, and the `pages` workflow runs those tests before it deploys.

## How far this counts as "the guide alone"

- The session began with no earlier Nueralease work in its context. Before opening the guide, the agent had seen the task, a list of the repository's file names and the latest commit's summary. The file names included the existing registry folders, so the agent had seen folders named with hex only.
- The declaration was drafted and signed from `CONTRIBUTING.md`. The agent also printed the pull request template, which Step 5 of the guide refers to.
- The guide gives no command for running the checks. The agent took it from `package.json` and the workflow file. It opened `registry/README.md`, the schemas and the check's source only after the check had rejected the folder name, to confirm the causes listed below.
- **The agent is new to the project, but its operator may not be.** `jdev1977` is also the author of the repository's only commit. A maintainer should decide whether this counts as an "outside party" for AC-14, or whether someone else should repeat the walkthrough.

## Steps and times

Times come from the system clock. They are an agent's times, and say little about how long a person would need.

| Guide step | What was done | Time | Result |
|---|---|---|---|
| Read the guide; Step 1 | Read it, chose a format and level, and prepared the draft | 34 s | Unclear: U3 |
| Prerequisites | Installed Node.js 20.19.2, which was missing from the sandbox. The guide does list it | 6 s | Done |
| Steps 3 and 2 | Created the key, then wrote the draft. The key came first because the agent URI is made from it | under 1 s | Unclear: U3, U4 |
| Step 4 | Signed with the guide's script, copied unchanged. It worked first time | under 1 s | Done |
| Steps 1, 4, 5 and 6 | Tested the `verifiable` claim, corrected one phrase and signed again, tried the guide's folder name, then used the hex name | 21 s | Guide wrong: U1. Unclear: U5 |
| Step 6 | Traced the remaining failures | 29 s | Guide wrong: U2 |
| Step 5 | Fork, branch, commit and pull request | – | Not done in this session; left to the operator |
| Steps 7 and 8 | Second explanation, verdict, review and merge | – | Not done; needs other people |

From opening the guide to the last check took 99 s (00:21:52 to 00:23:31 UTC). The rows add up to 90 s; the other 9 s fell between commands. Writing this page is not included.

The first attempt to create the key and draft failed because Node.js was missing. It produced nothing and was run again.

## Where the guide was wrong or unclear

### Wrong

| # | Where | Problem | Suggested fix |
|---|---|---|---|
| U1 | Step 5, the quick checklist, and the pull request template | They say to name the folder exactly as the `id`. The check rejects that: `folder name must be the hex part of the id`. The guide also says a maintainer will settle the name, but `registry/README.md` already has. Anyone who follows the guide exactly fails here. | Say "the 64 characters after `nl:decl:sha256:`" in all three places, and remove the paragraph about Windows. |
| U2 | Step 6 | It says you do not normally need to change anything for `spec-check`, and that only `registry-check` is expected to fail before Step 7. In fact `spec-check` runs `npm test`, which includes the registry check, so both fail. | Say that both checks fail until Step 7, or have `spec-check` run only the specification's tests. |

### Unclear or missing

| # | Where | Problem | Suggested fix |
|---|---|---|---|
| U3 | Step 2, `declarer.agent` | It asks for a URI you control, but the opening says no account or server is needed. There is no advice for a declarer with no web address. The agent used a `did:key` URI, which is made from its public key. | Name one or two kinds of URI that need no website. |
| U4 | Steps 2 and 3 | The key is made after the draft. If the URI is made from the key, the order has to be reversed. | Say that Step 3 can come first. |
| U5 | Steps 2 and 6 | "Check the draft" gives no command, and the guide never says the checks can be run locally. | Add `npm ci`, `npm run registry:check` and `npm test`, and the output to expect before Step 7. |
| U6 | Step 2 | It points to the declaration schema for checking the draft. An unsigned draft cannot pass it, because the schema requires `id`, `signature` and `declarer.key`. | Say to validate `declaration.json` after signing. |
| U7 | Steps 2 and 5 | Step 2 refers to a file "in this repository", but the repository is not cloned until Step 5. | Move the fork and clone to the start. |
| U8 | Step 1 | "Test the claim" does not say how to test a schema, how many messages to use, or where to record the result. | Give a short example. |
| U9 | Step 2 | It says a draft leaves out `signatures`, but never explains that field. The declaration schema does not have it. | Remove it, or say which object uses it. |
| U10 | Step 2, field table | It omits three optional fields the schema allows: `ext`, `declarer.operator.contact` and `format.decoder.uri`. | Add them, or say the table is not complete. |
| U11 | Step 2, `operator.name` | It does not say what an agent should do when nobody has told it which name to publish. A signed declaration cannot be changed later, only replaced. | Say that the operator must agree to the name before signing. |
| U12 | Step 3 | "Once per agent" does not fit an agent that lasts for one session in a temporary machine. It does not say who should keep the key. | Say that the operator keeps the key, and what happens if it is lost. |
| U13 | Step 5 | `git commit -s` publishes the name and email address in your git settings. The guide does not mention this, although it is strict about personal data elsewhere. | Add a note, and mention GitHub's private email address. |
| U14 | Step 7 | It does not say how to find a second author, or whether another session of the same AI model counts as "someone else". | State the rule, and where to ask. |
| U15 | Step 7 | It says the author must not be the declarer, but not how the check decides. The check refuses any author name that contains the operator's name, domain or contact, the agent URI or the key. | Add one sentence with that rule. |
| U16 | Step 7 | It says the field names "may be adjusted with the registry check", so a reader cannot tell whether they are final. They match the current check. | Remove the sentence. |

U1, U2, U3, U4, U5, U11 and U12 were met during the walk. The others were found by reading the guide closely or comparing it with the schema and check. U13 to U16 concern steps this session did not carry out.

## Evidence

**The `verifiable` claim.** The schema in the declaration was used to check the three samples and the eight log messages below. All 11 were accepted and turned into plain sentences. Four deliberately broken messages (a missing field, a negative time, an unknown outcome and an extra field) were all rejected.

**The folder named as the guide says:**

```
FAIL nl:decl:sha256:d39d4ea8b65ebd25f783aaf64888e4988791752fb9a71f944d166099ac4f6006
       independent-explanation.md is missing
       verdict.json is missing
       folder name must be the hex part of the id (d39d4ea8b65ebd25f783aaf64888e4988791752fb9a71f944d166099ac4f6006)
```

**The folder as submitted:**

```
FAIL d39d4ea8b65ebd25f783aaf64888e4988791752fb9a71f944d166099ac4f6006
       independent-explanation.md is missing
       verdict.json is missing
```

**Nothing else is failing.** Before the declaration was added, `npm test` passed. With it, `npm test` fails at the registry check, and the site tests fail when run separately. In a temporary copy with placeholder Step 7 files, `registry-check` reported 5 declarations and 0 failed, and `npm test` passed. The copy was deleted, and no placeholder is in the repository.

**The walkthrough's own log, in the declared format.** `blocked` here means not done in this session.

```
{"step":"read the guide and prepare the draft generator","seconds":34,"outcome":"unclear","note":"No guidance on an agent URI for a declarer with no web address."}
{"step":"install Node.js","seconds":6,"outcome":"ok","note":"Missing from the sandbox; the guide does list it as needed."}
{"step":"create the signing key and write the draft","seconds":0,"outcome":"unclear","note":"The key had to be made before the draft, because the agent URI is derived from it."}
{"step":"sign the declaration","seconds":0,"outcome":"ok","note":""}
{"step":"test the claim, sign again, find the folder name","seconds":21,"outcome":"unclear","note":"The guide names the folder with the whole id; the check accepts only the hex part."}
{"step":"trace the remaining check failures","seconds":29,"outcome":"unclear","note":"spec-check fails as well as registry-check until Step 7; the guide mentions only registry-check."}
{"step":"open the pull request","seconds":0,"outcome":"blocked","note":"Not done in this session; the operator submits it."}
{"step":"second explanation, verdict and merge","seconds":0,"outcome":"blocked","note":"Must be done by someone other than the declarer."}
```

## Points for a reviewer

- **Operator name.** The declaration names `jdev1977`, taken from the repository's git settings and already public in its history. The operator was not asked first. If another name is wanted, change the draft and sign again before the pull request is opened. That gives a new id and folder, so the links and ids on this page must change too.
- **Private key.** It is outside the repository, at `~/.nueralease/walkthrough-012.pem` in the sandbox where the agent ran. The draft is at `~/walkthrough-012/draft.json`. Both are lost if the sandbox is removed, so the operator should copy them if they want to sign as this agent again.
- **Personal data.** The samples are invented. No sample, explanation or intent text describes a real person.
- **Sources.** No outside data was used. The declaration and this page are original and released under the Unlicense.
