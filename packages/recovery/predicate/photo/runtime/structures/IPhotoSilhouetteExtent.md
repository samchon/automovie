# src/photo/runtime/structures/IPhotoSilhouetteExtent.ts#IPhotoSilhouetteExtent.top

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSilhouetteExtent.ts:11`: Its doc comment says: "Highest edge row, or null when the foreground reaches the top."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSilhouetteExtent.ts:11`: unproven. No check was traced that refuses a broken or non-finite `top`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSilhouetteExtent.ts:11`: a data member of `IPhotoSilhouetteExtent`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSilhouetteExtent.ts:11`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoSilhouetteExtent.ts#IPhotoSilhouetteExtent.bottom

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSilhouetteExtent.ts:14`: Its doc comment says: "Lowest edge row, or null when the foreground reaches the bottom."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSilhouetteExtent.ts:14`: unproven. No check was traced that refuses a broken or non-finite `bottom`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSilhouetteExtent.ts:14`: a data member of `IPhotoSilhouetteExtent`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSilhouetteExtent.ts:14`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
