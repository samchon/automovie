# src/photo/fit/IPhotoFaceOptions.ts#IPhotoFaceOptions.sites

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IPhotoFaceOptions.ts:11`: Its doc comment says: "The detector's points by name. MediaPipe's Face Mesh by default."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IPhotoFaceOptions.ts:11`: unproven. No check was traced that refuses a broken or non-finite `sites`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IPhotoFaceOptions.ts:11`: a data member of `IPhotoFaceOptions`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/fitPhotoFace.test.ts:104` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/fit/IPhotoFaceOptions.ts#IPhotoFaceOptions.part

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IPhotoFaceOptions.ts:14`: Its doc comment says: "The measures to read. `HUMAN_PHOTO_FACE` by default."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IPhotoFaceOptions.ts:14`: unproven. No check was traced that refuses a broken or non-finite `part`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IPhotoFaceOptions.ts:14`: a data member of `IPhotoFaceOptions`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/fit/IPhotoFaceOptions.ts:14`: the public tests of this type (`src/photo/fit/fitPhotoFace.test.ts`) never name `part`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
