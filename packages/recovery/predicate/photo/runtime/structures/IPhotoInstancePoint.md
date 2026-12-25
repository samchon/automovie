# src/photo/runtime/structures/IPhotoInstancePoint.ts#IPhotoInstancePoint.name

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoInstancePoint.ts:9`: Its doc comment says: "The output's name, or its index when the model names none."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoInstancePoint.ts:9`: unproven. No check was traced that refuses a broken or non-finite `name`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoInstancePoint.ts:9`: a data member of `IPhotoInstancePoint`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoInstancePoint.ts:9`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoInstancePoint.ts#IPhotoInstancePoint.x

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoInstancePoint.ts:12`: Its doc comment says: "Column in pixels."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoInstancePoint.ts:12`: unproven. No check was traced that refuses a broken or non-finite `x`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoInstancePoint.ts:12`: a data member of `IPhotoInstancePoint`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoInstancePoint.ts:12`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoInstancePoint.ts#IPhotoInstancePoint.y

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoInstancePoint.ts:15`: Its doc comment says: "Row in pixels."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoInstancePoint.ts:15`: unproven. No check was traced that refuses a broken or non-finite `y`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoInstancePoint.ts:15`: a data member of `IPhotoInstancePoint`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoInstancePoint.ts:15`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoInstancePoint.ts#IPhotoInstancePoint.confidence

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoInstancePoint.ts:21`: Its doc comment says: "The detector's score of this point, a relative weight and never a standard deviation, or null when it gives none."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoInstancePoint.ts:21`: unproven. No check was traced that refuses a broken or non-finite `confidence`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoInstancePoint.ts:21`: a data member of `IPhotoInstancePoint`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoInstancePoint.ts:21`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
