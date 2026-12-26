# src/photo/IPhotoPortrait.ts#IPhotoPortrait.neutral

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPortrait.ts:9`: Its doc comment says: "Fill omitted fields only. Confirm open eyes, relaxed features and unmirrored views."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPortrait.ts:9`: unproven. No check was traced that refuses a broken or non-finite `neutral`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPortrait.ts:9`: a data member of `IPhotoPortrait`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:114` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPortrait.ts#IPhotoPortrait.model

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPortrait.ts:11`: Its doc comment says: "Optional synthetic corrections from loadFaceFit."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPortrait.ts:11`: unproven. No check was traced that refuses a broken or non-finite `model`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPortrait.ts:11`: a data member of `IPhotoPortrait`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPortrait.ts:11`: the public tests of this type (`src/photo/recover.test.ts`) never name `model`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
