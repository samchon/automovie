# src/photo/IPhotoSubjectOptions.ts#IPhotoSubjectOptions.lengths

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectOptions.ts:4`: Its doc comment says: "Measured distances between named points. One of them gives a size to uncalibrated photos."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectOptions.ts:4`: unproven. No check was traced that refuses a broken or non-finite `lengths`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectOptions.ts:4`: a data member of `IPhotoSubjectOptions`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:120` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectOptions.ts#IPhotoSubjectOptions.outlierDeviations

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectOptions.ts:12`: Its doc comment says: "Residual, in standard deviations, from which a mark counts less than its square. Omit where no mark is grossly wrong."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectOptions.ts:12`: unproven. No check was traced that refuses a broken or non-finite `outlierDeviations`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectOptions.ts:12`: a data member of `IPhotoSubjectOptions`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:169` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectOptions.ts#IPhotoSubjectOptions.maxIterations

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectOptions.ts:21`: Its doc comment says: "Largest number of trial steps, 50 as in Ceres Solver. The result says whether it was reached."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectOptions.ts:21`: unproven. No check was traced that refuses a broken or non-finite `maxIterations`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectOptions.ts:21`: a data member of `IPhotoSubjectOptions`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoSubjectOptions.ts:21`: the public tests of this type (`src/photo/fitSubject.test.ts`, `src/photo/measureSubject.test.ts`) never name `maxIterations`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoSubjectOptions.ts#IPhotoSubjectOptions.ILength.from

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectOptions.ts:26`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectOptions.ts:26`: unproven. No check was traced that refuses a broken or non-finite `from`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectOptions.ts:26`: a data member of `ILength`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:55` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectOptions.ts#IPhotoSubjectOptions.ILength.to

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectOptions.ts:27`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectOptions.ts:27`: unproven. No check was traced that refuses a broken or non-finite `to`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectOptions.ts:27`: a data member of `ILength`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:117` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectOptions.ts#IPhotoSubjectOptions.ILength.length

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectOptions.ts:30`: Its doc comment says: "In the unit of the shape."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectOptions.ts:30`: unproven. No check was traced that refuses a broken or non-finite `length`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectOptions.ts:30`: a data member of `ILength`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:120` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectOptions.ts#IPhotoSubjectOptions.ILength.deviation

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectOptions.ts:37`: Its doc comment says: "Standard deviation in the same unit."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectOptions.ts:37`: unproven. No check was traced that refuses a broken or non-finite `deviation`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectOptions.ts:37`: a data member of `ILength`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:120` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
