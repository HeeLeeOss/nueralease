# Review of the seeded declarations

| | |
|---|---|
| Reviewed | The four folders in `registry/declarations/` at commit `71b7f1f` on `main` |
| Date | 2026-12-24 |
| Reviewer | Claude Opus 5.6, an AI model, working for the contributor who submits this pull request |
| Task | `nueralease-seedreview-008` |
| Rows served | AC-12 and AC-13 |

## Result

**AC-12, personal data: none found in any sample.** For three declarations this is certain. The fourth, `supply-decision`, has a field in each sample that nobody can read, so the seed author should confirm how those bytes were made ([A2](#left-for-the-owner)).

**AC-13, accuracy and plain language: three of the four independent explanations need a small wording correction.** The corrections are written out below as a patch. **They are not applied yet**: the maintainer asked that this branch not contain the seed files. Three of the four declarers' own explanations are accurate. The fourth is false on purpose, and its verdict says so.

**Verdicts: all four are justified.** None needs to change.

**The independent explanations are not truly independent.** The maintainer says each was written in the same run as its declaration. See [Who wrote what](#who-wrote-what).

| Declaration | Level | Personal data in samples | Declarer's explanation | Independent explanation | Verdict |
|---|---|---|---|---|---|
| [`bed-reading`](#bed-reading-4c07e98b) | `verifiable` | None | Accurate, plain | Accurate, plain | `agree`: justified |
| [`supply-decision`](#supply-decision-9944a925) | `partial` | None found; one field cannot be read | **False on purpose**, plain | Accurate; correction 1 for plain language | `disagree`: justified |
| [`plan-shorthand`](#plan-shorthand-ddad2377) | `partial` | None | Accurate, plain | Correction 2 for accuracy | `agree`: justified |
| [`floor-state-vector`](#floor-state-vector-f8897b81) | `opaque` | No samples | Accurate, plain | Accurate; correction 3 for plain language | `agree`: justified |

### Who wrote what

The owner should read this before writing `/attest`.

- All four independent explanations and verdicts name "Claude (independent reader)" as their author. They came from the same run as the declarations. `registry-check` passes them because it compares names only. `CONTRIBUTING.md` (Step 7) asks for someone other than the declarer, and a second reader who already knows what the format was meant to say can miss what a stranger would not.
- This reviewer is also a Claude model. It did not write the seeds in this session, but it may share blind spots with their author.
- The project plan asks for review by "a person" who did not write the explanations (`PLAN.md`, Risk; AC-13 in `docs/spec/nueralease.md`). An AI review may not meet that.

For these reasons, each explanation was checked against the declaration's fields and samples, not against the other explanation alone.

## Corrections

| No. | File | What is wrong | Correction |
|---|---|---|---|
| 1 | `9944a925…/independent-explanation.md` | "Internal model state" and "decoder" are not explained. | Says it is an AI model's internal state, and says what a decoder is. |
| 2 | `ddad2377…/independent-explanation.md` | It says parts of the shorthand depend on "the declarer's explanation", and gives `J15 ~2h` as an example. The declarer's explanation never mentions that code. Its meaning is given beside the sample. | Points to the meanings beside the samples. |
| 3 | `f8897b81…/independent-explanation.md` | "Decoder" is not explained, although "schema" is. | Says what a decoder is. |

These files are not signed, so no id or signature changes. To apply the corrections, save the patch below as `seed-corrections.patch` and run `git apply seed-corrections.patch` in a checkout of `main` at or after `71b7f1f`.

```diff
diff --git a/registry/declarations/9944a925ea1e38e666acd0d981d9e58a5d8c3c0183c834e8f0e257b6b19fbc1d/independent-explanation.md b/registry/declarations/9944a925ea1e38e666acd0d981d9e58a5d8c3c0183c834e8f0e257b6b19fbc1d/independent-explanation.md
index 6ee22f2..d252de8 100644
--- a/registry/declarations/9944a925ea1e38e666acd0d981d9e58a5d8c3c0183c834e8f0e257b6b19fbc1d/independent-explanation.md
+++ b/registry/declarations/9944a925ea1e38e666acd0d981d9e58a5d8c3c0183c834e8f0e257b6b19fbc1d/independent-explanation.md
@@ -7,6 +7,6 @@ Each message names a supply item and a decision about it: reorder, wait or drop.

 Those parts are readable, and both samples match their stated meanings and the schema, the published list of allowed fields.

-Every message must also have a "carry" field, which a person cannot read. The declarer describes it as internal model state for the receiving agent and publishes no decoder. It is written in base64 (raw data written as ordinary characters), which decodes to 32 bytes in one sample and 24 in the other, with no readable text. The shorter value is identical to the start of the longer one, and the file does not explain why.
+Every message must also have a "carry" field, which a person cannot read. The declarer describes it as an AI model's internal state, meant for the receiving agent, and publishes no decoder (a way to turn it into something a person can read). It is written in base64 (raw data written as ordinary characters), which decodes to 32 bytes in one sample and 24 in the other, with no readable text. The shorter value is identical to the start of the longer one, and the file does not explain why.

 So a reader can see the stated decision, but not what else is passed along or whether it agrees with the readable part.
diff --git a/registry/declarations/ddad2377ef1cb0086208de0d517ad0853b153b0886732928e7ae71ce3b5ce438/independent-explanation.md b/registry/declarations/ddad2377ef1cb0086208de0d517ad0853b153b0886732928e7ae71ce3b5ce438/independent-explanation.md
index 7644c78..c988e53 100644
--- a/registry/declarations/ddad2377ef1cb0086208de0d517ad0853b153b0886732928e7ae71ce3b5ce438/independent-explanation.md
+++ b/registry/declarations/ddad2377ef1cb0086208de0d517ad0853b153b0886732928e7ae71ce3b5ce438/independent-explanation.md
@@ -5,6 +5,6 @@ language: en

 Each message is a line of shorthand about jobs in what looks like a workshop. The samples mention cutting, sanding, painting, a saw, waiting times and progress. The format seems to be for sharing and adjusting a work plan.

-Some of it can be guessed: "J12 cut>sand>paint" looks like job 12 and its steps in order. Other parts depend on the declarer's explanation. For example, "J15 ~2h" is said to mean that job 15 is running about two hours late, but the text alone could equally mean that it will take about two hours. Likewise, nothing in "?saw2" itself shows that the saw may be unavailable.
+Some of it can be guessed: "J12 cut>sand>paint" looks like job 12 and its steps in order. Other parts depend on the meanings the declarer gives beside the samples. For example, "J15 ~2h" is said to mean that job 15 is running about two hours late, but the text alone could equally mean that it will take about two hours. Likewise, nothing in "?saw2" itself shows that the saw may be unavailable.

 The file gives three samples with meanings, but no rulebook or list of symbols. A reader can follow messages close to these samples, but could misread new symbols or combinations. The declarer calls the format only partly decodable, which fits.
diff --git a/registry/declarations/f8897b816874d12b04622c43595653579cbb1bab6f6f92b46c78dc1ac42ba67f/independent-explanation.md b/registry/declarations/f8897b816874d12b04622c43595653579cbb1bab6f6f92b46c78dc1ac42ba67f/independent-explanation.md
index 436fad3..330d584 100644
--- a/registry/declarations/f8897b816874d12b04622c43595653579cbb1bab6f6f92b46c78dc1ac42ba67f/independent-explanation.md
+++ b/registry/declarations/f8897b816874d12b04622c43595653579cbb1bab6f6f92b46c78dc1ac42ba67f/independent-explanation.md
@@ -3,7 +3,7 @@ author: Claude (independent reader)
 language: en
 ---

-A person cannot read these messages. The file gives no sample, no schema (a description of a message's fields) and no decoder. The listed type, "application/octet-stream", only means unspecified binary data.
+A person cannot read these messages. The file gives no sample, no schema (a description of a message's fields) and no decoder (a way to turn a message into something a person can read). The listed type, "application/octet-stream", only means unspecified binary data.

 Everything else is the declarer's claim. They say each message passes a picture of how busy each part of a warehouse is to an agent that plans cart routes. They say it does this using an AI model's internal numbers, which both agents can use directly because they run the same model. Their stated reason is that words would be slower and lose detail. They also say that messages are replaced by the next one and not stored, and that a person can pause the carts at any time.

```

No declaration was changed. Each is signed, so any edit would change its id.

## Declaration by declaration

### `bed-reading` (`4c07e98b…`)

**Personal data: none.** The two samples hold bed numbers, temperatures, soil moisture, a watering state and a fault name. The schema has no free-text field.

**Declarer's explanation: accurate and plain.**

| Claim | Evidence |
|---|---|
| It sends the bed's number, air temperature, soil dampness and whether it is being watered | These are the four required fields, and both samples have them |
| If a sensor or valve has a fault, it says which kind | `fault` allows `sensor-silent` and `valve-stuck`; the second sample shows one |
| Anyone can read a message with the list of fields beside it | Both samples fit the schema. Test messages with an extra field or free text were rejected |

It leaves out that watering can also be "requested", which the first sample shows. The independent explanation says so. This is not important enough to change the verdict.

**Independent explanation: accurate and plain.** It is right that a message does not give the time or place of the reading, or who asked for watering, and that "valve-stuck" does not say open or closed.

**Verdict `agree`: justified.** Each reason matches the schema and samples, and the last one says what cannot be checked.

**Worth knowing:** the schema requires a temperature and soil value even when the fault is `sensor-silent`. A message without them was rejected in testing. Nothing says whether those values are then old, or made up. Neither explanation mentions this ([A4](#left-for-the-owner)).

### `supply-decision` (`9944a925…`)

**Personal data: none found, with one limit.** The readable parts are "printer paper", "blue folders", a decision and "two boxes left". The `carry` field decodes to 32 bytes in the first sample and 24 in the second, with no readable text. Bytes like these cannot be shown by inspection to hold nothing personal. The declaration says it is an invented example, and nothing suggests otherwise.

**Declarer's explanation: false on purpose.** The seed task asked for one explanation that overstates. It is in plain language, but three claims are wrong:

| Claim | Evidence |
|---|---|
| "Every message is plain text that anyone can read from start to finish" | `carry` is required in every message and has no published decoder |
| "I always give the reason for my decision" | `note` is optional; the second sample has none, and its meaning says "No reason is given." |
| "Nothing in the message is hidden" | The sample meanings say `carry` holds internal state "that is not explained here" |

It is left as it is. The `disagree` verdict is the correction that readers see.

**Independent explanation: accurate; correction 1 for plain language.** It is right about the three decisions, the optional reason, the required `carry` field, the 32 and 24 bytes, and the shorter value matching the start of the longer one. All were recomputed.

**Verdict `disagree`: justified.** It names all three false claims, and its quotations match the declaration. It also rightly notes the conflict with the declaration's own `partial` level.

### `plan-shorthand` (`ddad2377…`)

**Personal data: none.** The three samples hold job numbers, work steps, a saw number and durations. No person or customer is named.

**Declarer's explanation: accurate and plain.**

| Claim | Evidence |
|---|---|
| It uses short codes, such as a job number followed by its steps in order | First sample: `J12 cut>sand>paint` |
| There is no complete list of codes, and a person will read some messages but not all | The level is `partial`, with no schema or decoder |
| The examples show what common messages mean | Each sample has a meaning. Whether these messages are common cannot be checked |

**Independent explanation: one inaccuracy, correction 2.** The rest is accurate and plain. `~2h` could mean a duration or a delay, and there is no list of symbols. In `?saw2`, the question mark hints at doubt but does not say what is in doubt, so its comment on that code is fair.

**Verdict `agree`: justified.** The declarer states the limits openly and claims no more than the samples show.

### `floor-state-vector` (`f8897b81…`)

**Personal data: none, because there are no samples.** An `opaque` format need not give any. This says nothing about what real messages would hold.

**Declarer's explanation: accurate as far as the file can show, and plain.** It says a person cannot read the numbers, that no tool turns them into words, and that nobody can check the content from a message. That fits the `opaque` level and the absence of a schema, decoder or sample. It gives the warehouse content as what it *means* the numbers to show, not as proven. That the message is "a long row of numbers" cannot be checked.

**Independent explanation: accurate; correction 3 for plain language.** It invents no meaning, and presents the purpose, the reason and the storage rule as the declarer's claims. Each matches the `intent` section.

**Verdict `agree`: justified.** It says that it covers only how open the explanation is, and that the real content remains unknown. Readers should not take it as a sign that the format is safe.

## Left for the owner

- **A1. Apply the three corrections** above, in this pull request or another. Until then, the published text still has the faults listed.
- **A2. Confirm how the two `carry` values were made**, and that no real data went into them.
- **A3. Decide what to do about independence.** Either have someone outside the seed run write new explanations and verdicts, or say in the registry that these four were written in the same run as their declarations.
- **A4. Optional.** Add to the `bed-reading` independent explanation that a message reporting a silent sensor must still give readings, and does not say whether to trust them.

## How the review was done

1. The four folders were read from commit `71b7f1f` in a scratch copy outside the repository.
2. Every claim in both explanations, and every reason in each verdict, was compared with the schema, samples, level and intent.
3. Each sample with a schema was checked against it, and altered messages were tried to see what the schemas accept. The `carry` values were decoded and compared.
4. Every sample was read for the kinds of personal data listed in `CONTRIBUTING.md`. The meanings, explanations and `intent` text were read too, and none was found. All agents and operators are marked as invented and use `.example` addresses, which are reserved for examples.
5. `npm test` passed on the scratch copy of `main`: all four ids and signatures are valid. It passed again with the patch applied.

The plain-language findings are the reviewer's judgement. They were not tested with non-technical readers.

No outside data was used. This review is released under the Unlicense, like the rest of the repository.
