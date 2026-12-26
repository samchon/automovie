# src/photo/runtime/structures/IPhotoDetectorBudget.ts#IPhotoDetectorBudget.bytes

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorBudget.ts:16`: Its doc comment says: "Largest accepted file, bytes. Any length when absent."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorBudget.ts:16`: unproven. No check was traced that refuses a broken or non-finite `bytes`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorBudget.ts:16`: a data member of `IPhotoDetectorBudget`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/AutoMovieRecoveryPhotoSession.test.ts:74` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/runtime/structures/IPhotoDetectorBudget.ts#IPhotoDetectorBudget.pixels

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorBudget.ts:26`: Its doc comment says: "Most pixels of the working image and of each region. A larger one is shrunk to fit, keeping its aspect, and each instance reports the scale. When absent, each detector gets the pixels its model set st…"

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorBudget.ts:26`: unproven. No check was traced that refuses a broken or non-finite `pixels`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorBudget.ts:26`: a data member of `IPhotoDetectorBudget`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetectorBudget.ts:26`: the public tests of this type (`src/photo/AutoMovieRecoveryPhotoSession.test.ts`) never name `pixels`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
