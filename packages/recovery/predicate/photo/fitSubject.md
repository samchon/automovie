# src/photo/fitSubject.ts#fitSubject

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fitSubject.ts:32` hands the work to `fitPhotoSubject`. Unproven. Some files of the chain cite works, but the origin of numbers such as `50` at `src/internal/photo-subject-fit/fitPhotoSubject.ts:153`, `1e-4` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:14`, `1e-3` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:15`, `1e-16` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:16` was not traced to them across 26 files and 1928 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fitSubject.ts:32` hands the work to `fitPhotoSubject`. `fitSubject.test.ts` asserts that what cannot be compared is named by its place while the rest is fitted, and that unseen measures stay `unresolved`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fitSubject.ts:32` hands the work to `fitPhotoSubject`. A search of its chain (26 files and 1928 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`fitSubject.test.ts` fits chairs and boxes under calibrated, noisy, unscaled and outline-only photos with known sizes and refusals. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
