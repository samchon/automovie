# src/photo/IPhotoPartOmission.ts#IPhotoPartOmission.field

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartOmission.ts:5`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartOmission.ts:5`: unproven. No check was traced that refuses a broken or non-finite `field`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartOmission.ts:5`: a data member of `IPhotoPartOmission`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:51` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartOmission.ts#IPhotoPartOmission.reason

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartOmission.ts:8`: Its doc comment says: "The first check the field failed, or the name of the condition that did not hold."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartOmission.ts:8`: unproven. No check was traced that refuses a broken or non-finite `reason`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartOmission.ts:8`: a data member of `IPhotoPartOmission`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:51` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
