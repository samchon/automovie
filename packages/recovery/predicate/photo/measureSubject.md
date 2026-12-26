# src/photo/measureSubject.ts#measureSubject

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/measureSubject.ts:26` hands the work to `measurePhotoMarks`. No file of its chain cites a work, yet it fixes numbers such as `9` at `src/internal/photo-recovery/checkPhotoRotation.ts:4`, `8` at `src/internal/photo-recovery/checkPhotoRotation.ts:8`, `4` at `src/internal/photo-recovery/checkPhotoRotation.ts:14`, `6` at `src/internal/photo-recovery/checkPhotoRotation.ts:17`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/measureSubject.ts:26` hands the work to `measurePhotoMarks`. `measureSubject.test.ts` asserts that undeclared names are named by path and the rest is measured.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/measureSubject.ts:26` hands the work to `measurePhotoMarks`. A search of its chain (17 files and 1265 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`measureSubject.test.ts` varies subjects, camera angles and scales with known answers and named omissions. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
