# Recovery contracts

## Named method and scale

Name the published mathematical or photogrammetric method and the [work](../../../../../.agents/skills/development/foreign-source.md#method) it comes from. For each constant, tolerance and limit, state its origin, its unit and the sizes it holds for. Name the unit and the source of every scale, as [measurement](../measurement/SKILL.md#scale) requires. State what the function returns when a limit ends its work.

## Findings and refusal

Refuse a broken or non-finite input, and a result that the arithmetic cannot represent, by a finding or a typed failure, never by a plausible number. Never record a default, an assumption or a fit as a measurement. Name beside the result what was left out, assumed or left undecided. For each result without a value, show why there is nothing to give.

## No hidden state or subject

The arguments, the declarations they carry and the stated constants decide the result. No call keeps state for a later call except in an object that the caller holds. A part that serves any subject knows no action, body, body part or kind of object. A part whose public name states a subject reads that subject from a declaration that a caller can replace.

## Promise on unrelated inputs

Test the promise through a public entry, the package root or `./photo`, on unrelated inputs, shapes, scales, poses and axes, against results whose answer is known. Assert a refusal or an undecided result as strictly as a success. Name the tests and what they vary.
