# src/photo/runtime/structures/IPhotoRegion.ts#IPhotoRegion.left

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoRegion.ts:13`: Its doc comment says: "First column."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoRegion.ts:13`: unproven. No check was traced that refuses a broken or non-finite `left`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoRegion.ts:13`: a data member of `IPhotoRegion`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:17` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/runtime/structures/IPhotoRegion.ts#IPhotoRegion.top

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoRegion.ts:20`: Its doc comment says: "First row."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoRegion.ts:20`: unproven. No check was traced that refuses a broken or non-finite `top`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoRegion.ts:20`: a data member of `IPhotoRegion`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:17` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/runtime/structures/IPhotoRegion.ts#IPhotoRegion.width

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoRegion.ts:28`: Its doc comment says: "Columns."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoRegion.ts:28`: unproven. No check was traced that refuses a broken or non-finite `width`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoRegion.ts:28`: a data member of `IPhotoRegion`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:17` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/runtime/structures/IPhotoRegion.ts#IPhotoRegion.height

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoRegion.ts:36`: Its doc comment says: "Rows."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoRegion.ts:36`: unproven. No check was traced that refuses a broken or non-finite `height`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoRegion.ts:36`: a data member of `IPhotoRegion`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:17` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
