# src/photo/IEdges.ts#IEdges.y

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IEdges.ts:2`: The row's unit and origin are not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IEdges.ts:2`: unproven. No check was traced that refuses a broken or non-finite `y`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IEdges.ts:2`: a data member of `IEdges`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:14` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IEdges.ts#IEdges.left

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IEdges.ts:3`: The column's unit and origin are not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IEdges.ts:3`: unproven. No check was traced that refuses a broken or non-finite `left`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IEdges.ts:3`: a data member of `IEdges`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:14` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IEdges.ts#IEdges.right

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IEdges.ts:4`: The column's unit and origin are not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IEdges.ts:4`: unproven. No check was traced that refuses a broken or non-finite `right`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IEdges.ts:4`: a data member of `IEdges`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:14` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IEdges.ts#IEdges.evidence

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IEdges.ts:11`: Its doc comment says: "A confirmed manual span defaults to exposed body edges. A clothing envelope asserts that both body edges lie inside the outlined interval at the same anatomical level. Unconfirmed or occluded edges ar…"

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IEdges.ts:11`: unproven. No check was traced that refuses a broken or non-finite `evidence`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IEdges.ts:11`: a data member of `IEdges`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:19` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IEdges.ts#IEdges.edgeError

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IEdges.ts:19`: Its doc comment says: "Maximum outward allowance per envelope edge in original pixels. Omit to withhold the bound until its allowance is known."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IEdges.ts:19`: unproven. No check was traced that refuses a broken or non-finite `edgeError`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IEdges.ts:19`: a data member of `IEdges`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:19` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
