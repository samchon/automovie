# src/photo/IPhotoReader.ts#IPhotoReader.read

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoReader.ts:9` declares it. The host implements it; the declaration states what a reading returns.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoReader.ts:9` declares it. Unproven. What the library does when a host implementation returns non-finite or malformed data was not traced for this method. Repair: check the returned data and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoReader.ts:9` declares it. A search of its chain (no further implementation file) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`recover.test.ts` supplies readers that succeed, fail and are aborted, and asserts what recovery does with each. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
