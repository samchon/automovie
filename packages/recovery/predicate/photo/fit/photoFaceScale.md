# src/photo/fit/photoFaceScale.ts#photoFaceScale

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/photoFaceScale.ts:14` hands the work to `HUMAN_PHOTO_SUBJECT`. The scale is the reference length in millimetres over its length in pixels, or the standing span between two marked levels; both sources are named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/photoFaceScale.ts:14` hands the work to `HUMAN_PHOTO_SUBJECT`. A missing, zero, `NaN`, infinite or unrepresentable reference gives `NaN`, never the standing-height scale, as `photoFaceScale.test.ts` asserts. No scale at all is `undefined`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/photoFaceScale.ts:14` hands the work to `HUMAN_PHOTO_SUBJECT`. A search of its chain (1 files and 72 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`photoFaceScale.test.ts` asserts two known scales and ten refused references. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
