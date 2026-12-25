# src/photo/runtime/structures/IPhotoDetection.ts#IPhotoDetection.width

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetection.ts:21`: Its doc comment says: "The photo's width after orientation, pixels."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetection.ts:21`: unproven. No check was traced that refuses a broken or non-finite `width`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetection.ts:21`: a data member of `IPhotoDetection`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetection.ts:21`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetection.ts#IPhotoDetection.height

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetection.ts:29`: Its doc comment says: "The photo's height after orientation, pixels."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetection.ts:29`: unproven. No check was traced that refuses a broken or non-finite `height`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetection.ts:29`: a data member of `IPhotoDetection`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetection.ts:29`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetection.ts#IPhotoDetection.backend

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetection.ts:32`: Its doc comment says: "The backend that ran the detectors."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetection.ts:32`: unproven. No check was traced that refuses a broken or non-finite `backend`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetection.ts:32`: a data member of `IPhotoDetection`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetection.ts:32`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetection.ts#IPhotoDetection.instances

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetection.ts:38`: Its doc comment says: "Everything every detector found: each person, face, animal or object. The built-in reader always gives it. A caller's own reader may omit it."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetection.ts:38`: unproven. No check was traced that refuses a broken or non-finite `instances`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetection.ts:38`: a data member of `IPhotoDetection`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetection.ts:38`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetection.ts#IPhotoDetection.person

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetection.ts:44`: Its doc comment says: "The best scored instance of the detector `person`, or null without one that has a score, a foreground and a confidence for each point."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetection.ts:44`: unproven. No check was traced that refuses a broken or non-finite `person`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetection.ts:44`: the generic detection result reserves a field for the detector id `person`. Repair: read instances by the ids that the model set declares.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetection.ts:44`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/runtime/structures/IPhotoDetection.ts#IPhotoDetection.face

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetection.ts:47`: Its doc comment says: "The best instance of the detector `face`, or null when none was requested or found."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetection.ts:47`: unproven. No check was traced that refuses a broken or non-finite `face`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetection.ts:47`: the generic detection result reserves a field for the detector id `face`. Repair: read instances by the ids that the model set declares.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/structures/IPhotoDetection.ts:47`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
