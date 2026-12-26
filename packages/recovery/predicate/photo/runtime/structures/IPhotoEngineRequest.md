# src/photo/runtime/structures/IPhotoEngineRequest.ts#IPhotoEngineRequest.files

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoEngineRequest.ts:7`: Its doc comment says: "The verified files of each graph, by its role."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoEngineRequest.ts:7`: unproven. No check was traced that refuses a broken or non-finite `files`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoEngineRequest.ts:7`: a data member of `IPhotoEngineRequest`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoEngineRequest.ts:7`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoEngineRequest.ts#IPhotoEngineRequest.options

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoEngineRequest.ts:10`: Its doc comment says: "The options the model set states."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoEngineRequest.ts:10`: unproven. No check was traced that refuses a broken or non-finite `options`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoEngineRequest.ts:10`: a data member of `IPhotoEngineRequest`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoEngineRequest.ts:10`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoEngineRequest.ts#IPhotoEngineRequest.backend

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoEngineRequest.ts:13`: Its doc comment says: "The backend to run."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoEngineRequest.ts:13`: unproven. No check was traced that refuses a broken or non-finite `backend`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoEngineRequest.ts:13`: a data member of `IPhotoEngineRequest`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoEngineRequest.ts:13`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
