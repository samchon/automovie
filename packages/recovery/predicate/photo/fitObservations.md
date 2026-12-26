# src/photo/fitObservations.ts#fitObservations

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fitObservations.ts:19` hands the work to `fitPhotoObservations`. Unproven. Some files of the chain cite works, but the origin of numbers such as `0.46317` at `src/internal/photo-part/HUMAN_PHOTO_FACE_PART.ts:37`, `0.070909939706326` at `src/internal/photo-part/HUMAN_PHOTO_FACE_PART.ts:37`, `2.473255` at `src/internal/photo-part/HUMAN_PHOTO_FACE_PART.ts:38`, `0.032100144773722` at `src/internal/photo-part/HUMAN_PHOTO_FACE_PART.ts:38` was not traced to them across 28 files and 2049 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fitObservations.ts:19` hands the work to `fitPhotoObservations`. Unproven. The chain (28 files and 2049 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fitObservations.ts:19` hands the work to `fitPhotoObservations`. It delegates to `src/internal/human-photo/` and produces Human parameters, while its public name states no subject and no declaration replaces it. Repair: move it under a Human name or take the subject declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`fit.heldOut.test.ts` checks held-out yaws and `recover.test.ts` varies views, portraits and invalid selections through `fit`. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
