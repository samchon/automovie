# src/photo/runtime/IPhotoControlEstimate.ts#IPhotoControlEstimate.names

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/IPhotoControlEstimate.ts:4`: Its doc comment says: "The control each value belongs to."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/IPhotoControlEstimate.ts:4`: unproven. No check was traced that refuses a broken or non-finite `names`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/IPhotoControlEstimate.ts:4`: a data member of `IPhotoControlEstimate`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/IPhotoControlEstimate.ts:4`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/IPhotoControlEstimate.ts#IPhotoControlEstimate.controls

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/IPhotoControlEstimate.ts:5`: The unit and range of the values are not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/IPhotoControlEstimate.ts:5`: unproven. No check was traced that refuses a broken or non-finite `controls`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/IPhotoControlEstimate.ts:5`: a data member of `IPhotoControlEstimate`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/IPhotoControlEstimate.ts:5`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/IPhotoControlEstimate.ts#IPhotoControlEstimate.errors

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/IPhotoControlEstimate.ts:6`: Which error it is and in which unit is not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/IPhotoControlEstimate.ts:6`: unproven. No check was traced that refuses a broken or non-finite `errors`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/IPhotoControlEstimate.ts:6`: a data member of `IPhotoControlEstimate`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/IPhotoControlEstimate.ts:6`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
