# src/photo/IPhotoImage.ts#IPhotoImage.type

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoImage.ts:4`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoImage.ts:4`: unproven. No check was traced that refuses a broken or non-finite `type`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoImage.ts:4`: a data member of `IPhotoImage`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:12` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoImage.ts#IPhotoImage.image

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoImage.ts:5`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoImage.ts:5`: unproven. No check was traced that refuses a broken or non-finite `image`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoImage.ts:5`: a data member of `IPhotoImage`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:10` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
