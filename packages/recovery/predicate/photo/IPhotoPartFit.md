# src/photo/IPhotoPartFit.ts#IPhotoPartFit.scale

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartFit.ts:9`: Its doc comment says: "Null when the supplied scale is invalid, or without one when the known length is not seen."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartFit.ts:9`: unproven. No check was traced that refuses a broken or non-finite `scale`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartFit.ts:9`: a data member of `IPhotoPartFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:66` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartFit.ts#IPhotoPartFit.pose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartFit.ts:12`: Its doc comment says: "Null when the visible known points span no volume."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartFit.ts:12`: unproven. No check was traced that refuses a broken or non-finite `pose`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartFit.ts:12`: a data member of `IPhotoPartFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:44` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartFit.ts#IPhotoPartFit.conditions

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartFit.ts:15`: Its doc comment says: "Widest gap of each condition in its unit, or null when a point is missing."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartFit.ts:15`: unproven. No check was traced that refuses a broken or non-finite `conditions`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartFit.ts:15`: a data member of `IPhotoPartFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPartFit.ts:15`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `conditions`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoPartFit.ts#IPhotoPartFit.estimates

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartFit.ts:18`: Its doc comment says: "Measured fields in the order of the part."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartFit.ts:18`: unproven. No check was traced that refuses a broken or non-finite `estimates`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartFit.ts:18`: a data member of `IPhotoPartFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:43` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartFit.ts#IPhotoPartFit.omissions

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartFit.ts:21`: Its doc comment says: "Fields the photo does not show, in the order of the part."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartFit.ts:21`: unproven. No check was traced that refuses a broken or non-finite `omissions`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartFit.ts:21`: a data member of `IPhotoPartFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:41` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
