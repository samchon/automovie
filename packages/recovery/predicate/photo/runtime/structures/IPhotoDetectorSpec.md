# src/photo/runtime/structures/IPhotoDetectorSpec.ts#IPhotoDetectorSpec.id

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:11`: Its doc comment says: "The detector's name in every result. The best instance of `person` and of `face` also stands under those fields of the detection, which the measuring functions read."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:11`: unproven. No check was traced that refuses a broken or non-finite `id`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:11`: a data member of `IPhotoDetectorSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:11`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetectorSpec.ts#IPhotoDetectorSpec.engine

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:18`: Its doc comment says: "`blazepose` or `face-mesh`, which the packaged worker holds, or a module under the models root whose default export is an IPhotoEngine, such as `engines/horse.js`."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:18`: unproven. No check was traced that refuses a broken or non-finite `engine`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:18`: a data member of `IPhotoDetectorSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:18`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetectorSpec.ts#IPhotoDetectorSpec.reads

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:21`: Its doc comment says: "Whether it reads the whole photo or each region of the request."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:21`: unproven. No check was traced that refuses a broken or non-finite `reads`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:21`: a data member of `IPhotoDetectorSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:21`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetectorSpec.ts#IPhotoDetectorSpec.pixels

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:30`: Its doc comment says: "Most pixels of an image worth giving to it, when the host states no limit. Omit it to read the photo or region unreduced."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:30`: unproven. No check was traced that refuses a broken or non-finite `pixels`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:30`: a data member of `IPhotoDetectorSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:30`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetectorSpec.ts#IPhotoDetectorSpec.graphs

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:33`: Its doc comment says: "Its files by the role the engine asks for."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:33`: unproven. No check was traced that refuses a broken or non-finite `graphs`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:33`: a data member of `IPhotoDetectorSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:33`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetectorSpec.ts#IPhotoDetectorSpec.points

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:40`: Its doc comment says: "Names for the engine's outputs, each with its index there. Outputs without a name are dropped. Omit it to keep them all in the engine's order, which the fit of a portrait needs from the detector `face…"

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:40`: unproven. No check was traced that refuses a broken or non-finite `points`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:40`: a data member of `IPhotoDetectorSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:40`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetectorSpec.ts#IPhotoDetectorSpec.options

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:43`: Its doc comment says: "Options of the engine, which refuses one it does not know."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:43`: unproven. No check was traced that refuses a broken or non-finite `options`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:43`: a data member of `IPhotoDetectorSpec`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetectorSpec.ts:43`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
