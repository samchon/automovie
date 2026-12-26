# src/photo/IMarks.ts#IMarks.levels

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IMarks.ts:7`: Its doc comment says: "Image rows by landmark."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IMarks.ts:7`: unproven. No check was traced that refuses a broken or non-finite `levels`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IMarks.ts:7`: a data member of `IMarks`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:13` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IMarks.ts#IMarks.points

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IMarks.ts:10`: Its doc comment says: "Image points by landmark, where the column is known too."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IMarks.ts:10`: unproven. No check was traced that refuses a broken or non-finite `points`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IMarks.ts:10`: a data member of `IMarks`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measureSubject.test.ts:105` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IMarks.ts#IMarks.spans

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IMarks.ts:13`: Its doc comment says: "Outline edges by width measure or section."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IMarks.ts:13`: unproven. No check was traced that refuses a broken or non-finite `spans`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IMarks.ts:13`: a data member of `IMarks`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:14` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IMarks.ts#IMarks.length

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IMarks.ts:16`: Its doc comment says: "True length of a reference object in millimetres."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IMarks.ts:16`: unproven. No check was traced that refuses a broken or non-finite `length`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IMarks.ts:16`: a data member of `IMarks`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:101` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IMarks.ts#IMarks.pixels

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IMarks.ts:19`: Its doc comment says: "The reference object's length on the photo."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IMarks.ts:19`: unproven. No check was traced that refuses a broken or non-finite `pixels`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IMarks.ts:19`: a data member of `IMarks`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:101` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
