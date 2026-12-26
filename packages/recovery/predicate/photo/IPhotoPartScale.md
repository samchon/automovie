# src/photo/IPhotoPartScale.ts#IPhotoPartScale.IMeasured.type

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartScale.ts:7`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartScale.ts:7`: unproven. No check was traced that refuses a broken or non-finite `type`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartScale.ts:7`: a data member of `IMeasured`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:66` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartScale.ts#IPhotoPartScale.IMeasured.mmPerPixel

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartScale.ts:14`: Its doc comment says: "Millimetres per photo pixel." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartScale.ts:14`: unproven. No check was traced that refuses a broken or non-finite `mmPerPixel`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartScale.ts:14`: a data member of `IMeasured`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPartScale.ts:14`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `mmPerPixel`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoPartScale.ts#IPhotoPartScale.IAssumed.type

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartScale.ts:19`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartScale.ts:19`: unproven. No check was traced that refuses a broken or non-finite `type`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartScale.ts:19`: a data member of `IAssumed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:66` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartScale.ts#IPhotoPartScale.IAssumed.field

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartScale.ts:22`: Its doc comment says: "The measure of the known length."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartScale.ts:22`: unproven. No check was traced that refuses a broken or non-finite `field`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartScale.ts:22`: a data member of `IAssumed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPartScale.ts:22`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `field`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoPartScale.ts#IPhotoPartScale.IAssumed.length

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartScale.ts:25`: Its doc comment says: "The known length in millimetres."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartScale.ts:25`: unproven. No check was traced that refuses a broken or non-finite `length`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartScale.ts:25`: a data member of `IAssumed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPartScale.ts:25`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `length`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoPartScale.ts#IPhotoPartScale.IAssumed.mmPerPixel

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartScale.ts:32`: Its doc comment says: "Millimetres per photo pixel that the length implies." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartScale.ts:32`: unproven. No check was traced that refuses a broken or non-finite `mmPerPixel`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartScale.ts:32`: a data member of `IAssumed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPartScale.ts:32`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `mmPerPixel`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
