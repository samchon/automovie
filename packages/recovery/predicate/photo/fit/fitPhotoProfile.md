# src/photo/fit/fitPhotoProfile.ts#fitPhotoProfile

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/fitPhotoProfile.ts:21` hands the work to `PHOTO_FIT_EXTENT`, `PHOTO_FIT_VIEWS`, `centralProfileWidth`, `PhotoSilhouette`. No file of its chain (8 files and 222 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/fitPhotoProfile.ts:21` hands the work to `PHOTO_FIT_EXTENT`, `PHOTO_FIT_VIEWS`, `centralProfileWidth`, `PhotoSilhouette`. `fitPhotoProfile.test.ts` asserts `null` for invalid spans, unseen levels, point contacts and `NaN` levels.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/fitPhotoProfile.ts:21` hands the work to `PHOTO_FIT_EXTENT`, `PHOTO_FIT_VIEWS`, `centralProfileWidth`, `PhotoSilhouette`. A search of its chain (8 files and 222 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`fitPhotoProfile.test.ts` varies silhouettes, arms, gaps and invalid spans with known widths. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
