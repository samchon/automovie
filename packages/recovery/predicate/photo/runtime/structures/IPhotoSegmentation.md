# src/photo/runtime/structures/IPhotoSegmentation.ts#IPhotoSegmentation.width

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSegmentation.ts:6`: Its doc comment says: "Size of the photo that was read."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSegmentation.ts:6`: unproven. No check was traced that refuses a broken or non-finite `width`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSegmentation.ts:6`: a data member of `IPhotoSegmentation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSegmentation.ts:6`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoSegmentation.ts#IPhotoSegmentation.height

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSegmentation.ts:7`: this numeric member has no doc comment, so neither its unit nor its source is named. Repair: document both.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSegmentation.ts:7`: unproven. No check was traced that refuses a broken or non-finite `height`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSegmentation.ts:7`: a data member of `IPhotoSegmentation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSegmentation.ts:7`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoSegmentation.ts#IPhotoSegmentation.labels

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSegmentation.ts:10`: Its doc comment says: "Row-major place of each pixel's class in `classes`, top row first."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSegmentation.ts:10`: unproven. No check was traced that refuses a broken or non-finite `labels`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSegmentation.ts:10`: a data member of `IPhotoSegmentation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSegmentation.ts:10`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoSegmentation.ts#IPhotoSegmentation.classes

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSegmentation.ts:13`: Its doc comment says: "Every class of the model in its order."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSegmentation.ts:13`: unproven. No check was traced that refuses a broken or non-finite `classes`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSegmentation.ts:13`: a data member of `IPhotoSegmentation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSegmentation.ts:13`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
