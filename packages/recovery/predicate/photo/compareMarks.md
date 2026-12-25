# src/photo/compareMarks.ts#compareMarks

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/compareMarks.ts:35` hands the work to `comparePhotoMarks`, `readPhotoKnown`, `HUMAN_PHOTO_SUBJECT`. No file of its chain cites a work, yet it fixes numbers such as `8` at `src/internal/photo-measure/PHOTO_ROTATION_ERROR.ts:2`, `9` at `src/internal/photo-recovery/checkPhotoRotation.ts:4`, `8` at `src/internal/photo-recovery/checkPhotoRotation.ts:8`, `4` at `src/internal/photo-recovery/checkPhotoRotation.ts:14`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/compareMarks.ts:35` hands the work to `comparePhotoMarks`, `readPhotoKnown`, `HUMAN_PHOTO_SUBJECT`. `compareMarks.test.ts` asserts a path for an invalid row, an unusable stature and an unrepresentable comparison, and keeps the other marks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/compareMarks.ts:35` hands the work to `comparePhotoMarks`, `readPhotoKnown`, `HUMAN_PHOTO_SUBJECT`. The public name states no subject, yet it reads Human anatomy fields and `HUMAN_PHOTO_SUBJECT` (`src/photo/compareMarks.ts:41`), which no caller can replace. Repair: name the Human subject or take the declaration as an argument.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`compareMarks.test.ts` varies envelopes, cameras, scales and stature edits with known residuals and refusals. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
