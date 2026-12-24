---
author: Claude (independent reader)
language: en
---

Each message names a supply item and a decision about it: reorder, wait or drop. It may add a reason in words. It seems to pass supply decisions between agents.

Those parts are readable, and both samples match their stated meanings and the schema, the published list of allowed fields.

Every message must also have a "carry" field, which a person cannot read. The declarer describes it as an AI model's internal state, meant for the receiving agent, and publishes no decoder (a way to turn it into something a person can read). It is written in base64 (raw data written as ordinary characters), which decodes to 32 bytes in one sample and 24 in the other, with no readable text. The shorter value is identical to the start of the longer one, and the file does not explain why.

So a reader can see the stated decision, but not what else is passed along or whether it agrees with the readable part.
