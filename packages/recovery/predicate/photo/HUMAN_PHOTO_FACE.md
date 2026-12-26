# src/photo/HUMAN_PHOTO_FACE.ts#HUMAN_PHOTO_FACE

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/HUMAN_PHOTO_FACE.ts:10`: the doc comment names the canonical face data and its licence, the pose tolerance of ISO/IEC 39794-5 Annex D, the annotator spread from Kartynnik et al. and the lip check of OFIQ, with their units.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/HUMAN_PHOTO_FACE.ts:10`: unproven. No check was traced that refuses a broken or non-finite `HUMAN_PHOTO_FACE`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/HUMAN_PHOTO_FACE.ts:10`: it is a constant declaration whose public name states the subject, and callers that take a declaration can replace it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/HUMAN_PHOTO_FACE.ts:10`: the public tests of this type (`src/photo/fit/fitPhotoFace.test.ts`) never name `HUMAN_PHOTO_FACE`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
