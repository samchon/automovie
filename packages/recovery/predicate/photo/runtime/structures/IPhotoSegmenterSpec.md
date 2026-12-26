# src/photo/runtime/structures/IPhotoSegmenterSpec.ts#IPhotoSegmenterSpec.id

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:6`: Its doc comment says: "The name a caller asks for. `PhotoDetector.hair` asks for `hair`."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:6`: unproven. No check was traced that refuses a broken or non-finite `id`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:6`: a data member of `IPhotoSegmenterSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:6`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoSegmenterSpec.ts#IPhotoSegmenterSpec.engine

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:13`: Its doc comment says: "`tflite-segmenter`, which the packaged worker holds, or a module under the models root whose default export is an IPhotoEngine that answers with one masked instance for each class."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:13`: unproven. No check was traced that refuses a broken or non-finite `engine`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:13`: a data member of `IPhotoSegmenterSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:13`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoSegmenterSpec.ts#IPhotoSegmenterSpec.graphs

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:16`: Its doc comment says: "Its files by the role the engine asks for."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:16`: unproven. No check was traced that refuses a broken or non-finite `graphs`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:16`: a data member of `IPhotoSegmenterSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:16`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoSegmenterSpec.ts#IPhotoSegmenterSpec.classes

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:25`: Its doc comment says: "The names of its classes in the model's order. A model with a single foreground value has two, the background first."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:25`: unproven. No check was traced that refuses a broken or non-finite `classes`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:25`: a data member of `IPhotoSegmenterSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:25`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoSegmenterSpec.ts#IPhotoSegmenterSpec.options

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:28`: Its doc comment says: "Options of the engine, which refuses one it does not know."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:28`: unproven. No check was traced that refuses a broken or non-finite `options`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:28`: a data member of `IPhotoSegmenterSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:28`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoSegmenterSpec.ts#IPhotoSegmenterSpec.notice

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:31`: Its doc comment says: "Source and licence of the model, which the installer writes beside it."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:31`: unproven. No check was traced that refuses a broken or non-finite `notice`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:31`: a data member of `IPhotoSegmenterSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoSegmenterSpec.ts:31`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
