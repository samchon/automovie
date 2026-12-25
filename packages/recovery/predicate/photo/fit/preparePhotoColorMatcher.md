# src/photo/fit/preparePhotoColorMatcher.ts#preparePhotoColorMatcher

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/preparePhotoColorMatcher.ts:21` hands the work to `recoveryAdmissionFinding`, `srgbHexToOklab`. Unproven. Some files of the chain cite works, but the origin of numbers such as `0.4122214708` at `src/internal/photo-fit/srgbHexToOklab.ts:19`, `0.5363325363` at `src/internal/photo-fit/srgbHexToOklab.ts:19`, `0.0514459929` at `src/internal/photo-fit/srgbHexToOklab.ts:19`, `0.2119034982` at `src/internal/photo-fit/srgbHexToOklab.ts:22` was not traced to them across 2 files and 55 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/preparePhotoColorMatcher.ts:21` hands the work to `recoveryAdmissionFinding`, `srgbHexToOklab`. `preparePhotoColorMatcher.test.ts` asserts no color for missing or partly transparent pixels, no matcher for an empty palette and the distance beside each match.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/preparePhotoColorMatcher.ts:21` hands the work to `recoveryAdmissionFinding`, `srgbHexToOklab`. A search of its chain (2 files and 55 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`preparePhotoColorMatcher.test.ts` varies palettes, swatches and transparency and asserts refusals. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
