# src/photo/measureMarks.ts#measureMarks

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/measureMarks.ts:18` hands the work to `measureRecoveryHumanPhoto`. No file of its chain cites a work, yet it fixes numbers such as `9` at `src/internal/photo-recovery/checkPhotoRotation.ts:4`, `8` at `src/internal/photo-recovery/checkPhotoRotation.ts:8`, `4` at `src/internal/photo-recovery/checkPhotoRotation.ts:14`, `6` at `src/internal/photo-recovery/checkPhotoRotation.ts:17`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/measureMarks.ts:18` hands the work to `measureRecoveryHumanPhoto`. It shares `measureRecoveryHumanPhoto`, whose findings for unusable marks and scales are asserted by `compareMarks.test.ts` and `measureRecoveryHumanPhoto.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/measureMarks.ts:18` hands the work to `measureRecoveryHumanPhoto`. The public name states no subject, yet it reads Human anatomy fields and the fixed Human measurement (`src/photo/measureMarks.ts:22`), which no caller can replace. Repair: name the Human subject or take the declaration as an argument.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`compareMarks.test.ts` asserts known lengths and paths for invalid rows and scales. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
