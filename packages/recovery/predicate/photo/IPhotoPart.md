# src/photo/IPhotoPart.ts#IPhotoPart.shape

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:16`: Its doc comment says: "Points whose places on the part are known. They turn the part toward the camera, so four of them have to span a volume. Positions share any unit, with x toward the part's left, y up and z out of its f…"

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:16`: unproven. No check was traced that refuses a broken or non-finite `shape`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:16`: a data member of `IPhotoPart`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:15` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.tiltDegrees

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:24`: Its doc comment says: "Largest angle between a length and the picture at which it is measured." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:24`: unproven. No check was traced that refuses a broken or non-finite `tiltDegrees`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:24`: a data member of `IPhotoPart`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:16` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.frontOnly

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:30`: Its doc comment says: "The detector also places points it cannot see, as face detectors do. Then nothing is read once the part turns by more than the largest tilt."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:30`: unproven. No check was traced that refuses a broken or non-finite `frontOnly`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:30`: a data member of `IPhotoPart`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPart.ts:30`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `frontOnly`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoPart.ts#IPhotoPart.scale

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:33`: Its doc comment says: "The measure whose known length sets the scale of a photo without one."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:33`: unproven. No check was traced that refuses a broken or non-finite `scale`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:33`: a data member of `IPhotoPart`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:17` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.conditions

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:36`: Its doc comment says: "What has to hold before a measure that names it is read."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:36`: unproven. No check was traced that refuses a broken or non-finite `conditions`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:36`: a data member of `IPhotoPart`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:18` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.spans

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:38`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:38`: unproven. No check was traced that refuses a broken or non-finite `spans`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:38`: a data member of `IPhotoPart`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:19` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.ISite.position

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:44`: this numeric member has no doc comment, so neither its unit nor its source is named. Repair: document both.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:44`: unproven. No check was traced that refuses a broken or non-finite `position`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:44`: a data member of `ISite`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:15` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.ISite.weight

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:51`: Its doc comment says: "How much the point counts in the turn."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:51`: unproven. No check was traced that refuses a broken or non-finite `weight`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:51`: a data member of `ISite`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:15` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.ICondition.pairs

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:57`: Its doc comment says: "Pairs of points. The widest gap counts."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:57`: unproven. No check was traced that refuses a broken or non-finite `pairs`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:57`: a data member of `ICondition`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPart.ts:57`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `pairs`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoPart.ts#IPhotoPart.ICondition.unit

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:60`: Its doc comment says: "Two points whose distance is the unit of the gap."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:60`: unproven. No check was traced that refuses a broken or non-finite `unit`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:60`: a data member of `ICondition`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPart.ts:60`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `unit`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoPart.ts#IPhotoPart.ICondition.maximum

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:67`: Its doc comment says: "Largest gap that meets the condition, in that unit."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:67`: unproven. No check was traced that refuses a broken or non-finite `maximum`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:67`: a data member of `ICondition`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:69` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.ISpan.field

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:73`: Its doc comment says: "Path of the measure in the parameters it belongs to."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:73`: unproven. No check was traced that refuses a broken or non-finite `field`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:73`: a data member of `ISpan`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:20` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.ISpan.from

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:79`: Its doc comment says: "The points the length can start at. Of several, the one farthest against the direction counts, as at the edge of a rounded outline."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:79`: unproven. No check was traced that refuses a broken or non-finite `from`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:79`: a data member of `ISpan`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:20` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.ISpan.to

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:82`: Its doc comment says: "The points the length can end at, the farthest along the direction."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:82`: unproven. No check was traced that refuses a broken or non-finite `to`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:82`: a data member of `ISpan`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:20` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.ISpan.direction

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:85`: Its doc comment says: "Direction of the length on the part, of any length."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:85`: unproven. No check was traced that refuses a broken or non-finite `direction`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:85`: a data member of `ISpan`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:20` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.ISpan.conditions

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:88`: Its doc comment says: "Conditions of the measure, in the order they are checked."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:88`: unproven. No check was traced that refuses a broken or non-finite `conditions`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:88`: a data member of `ISpan`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:18` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPart.ts#IPhotoPart.ISpan.corrected

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPart.ts:94`: Its doc comment says: "The direction differs too much between subjects, so the bare length is never taken. Only a correction supplies the measure."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPart.ts:94`: unproven. No check was traced that refuses a broken or non-finite `corrected`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPart.ts:94`: a data member of `ISpan`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoPart.ts:94`: the public tests of this type (`src/photo/measurePart.test.ts`, `src/photo/fit/fitPhotoFace.test.ts`) never name `corrected`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
