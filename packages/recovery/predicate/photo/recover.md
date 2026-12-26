# src/photo/recover.ts#recover

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/recover.ts:23` hands the work to `recoverPhotoImages`. Unproven. Some files of the chain cite works, but the origin of numbers such as `0.46317` at `src/internal/photo-part/HUMAN_PHOTO_FACE_PART.ts:37`, `0.070909939706326` at `src/internal/photo-part/HUMAN_PHOTO_FACE_PART.ts:37`, `2.473255` at `src/internal/photo-part/HUMAN_PHOTO_FACE_PART.ts:38`, `0.032100144773722` at `src/internal/photo-part/HUMAN_PHOTO_FACE_PART.ts:38` was not traced to them across 43 files and 2927 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/recover.ts:23` hands the work to `recoverPhotoImages`. `recover.test.ts` asserts that each unreadable photo, invalid crop or neutral selection is named once and the rest is measured.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/recover.ts:23` hands the work to `recoverPhotoImages`. It delegates to `src/internal/human-photo/` and produces Human parameters, while its public name states no subject and no declaration replaces it. Repair: move it under a Human name or take the subject declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`recover.test.ts` varies photo sets, readers, aborts, crops and neutral views with named failures. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
