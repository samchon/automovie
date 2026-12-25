# src/photo/IPhotoPartOptions.ts#IPhotoPartOptions.mmPerPixel

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartOptions.ts:4`: Its doc comment says: "Millimetres per pixel at the part. Omit to use a known length instead." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartOptions.ts:4`: unproven. No check was traced that refuses a broken or non-finite `mmPerPixel`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartOptions.ts:4`: a data member of `IPhotoPartOptions`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:40` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartOptions.ts#IPhotoPartOptions.known

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartOptions.ts:7`: Its doc comment says: "Known lengths by measure, in millimetres. The part's scale measure is read."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartOptions.ts:7`: unproven. No check was traced that refuses a broken or non-finite `known`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartOptions.ts:7`: a data member of `IPhotoPartOptions`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:65` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartOptions.ts#IPhotoPartOptions.limits

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartOptions.ts:14`: Its doc comment says: "Allowed range of each measure, in millimetres. The owner of the parameters states them, such as `AutoMovieHumanParameters.limits("head")`. A measure without limits only has to be positive."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartOptions.ts:14`: unproven. No check was traced that refuses a broken or non-finite `limits`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartOptions.ts:14`: a data member of `IPhotoPartOptions`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:70` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartOptions.ts#IPhotoPartOptions.tiltDegrees

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartOptions.ts:17`: Its doc comment says: "Replaces the part's own largest tilt." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartOptions.ts:17`: unproven. No check was traced that refuses a broken or non-finite `tiltDegrees`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartOptions.ts:17`: a data member of `IPhotoPartOptions`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPartOptions.ts:17`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `tiltDegrees`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoPartOptions.ts#IPhotoPartOptions.correction

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartOptions.ts:20`: Its doc comment says: "Better lengths than the bare distances, from a model of what a view hides."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartOptions.ts:20`: unproven. No check was traced that refuses a broken or non-finite `correction`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartOptions.ts:20`: a data member of `IPhotoPartOptions`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPartOptions.ts:20`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `correction`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
