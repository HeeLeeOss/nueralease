---
author: Claude (independent reader)
language: en
---

Each message is a short status report about one numbered planting bed. It gives the air temperature in degrees Celsius, the soil moisture as a percentage, and whether watering is off, requested or running. It can also name one of two faults: a silent sensor or a stuck valve. It seems to be for monitoring beds and their watering.

The file includes a schema, a published list of the allowed fields and values. Both samples fit it, and their stated meanings match their contents. No other fields are allowed, and none of the listed fields takes free text, so a reader can decode every message that follows the schema.

A message does not say when the reading was taken, where the bed is, or who asked for watering. In the second sample, "valve-stuck" does not say whether the valve is stuck open or closed.
