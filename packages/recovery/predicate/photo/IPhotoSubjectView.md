# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.camera

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:8`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:8`: unproven. No check was traced that refuses a broken or non-finite `camera`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:8`: a data member of `IPhotoSubjectView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:58` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.landmarks

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:11`: Its doc comment says: "Marked points of the subject by name."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:11`: unproven. No check was traced that refuses a broken or non-finite `landmarks`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:11`: a data member of `IPhotoSubjectView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:31` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.outline

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:14`: Its doc comment says: "The edge of the subject against the background."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:14`: unproven. No check was traced that refuses a broken or non-finite `outline`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:14`: a data member of `IPhotoSubjectView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:154` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IPerspective.type

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:23`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:23`: unproven. No check was traced that refuses a broken or non-finite `type`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:23`: a data member of `IPerspective`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:51` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IPerspective.intrinsic

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:26`: Its doc comment says: "Row-major 3 by 3 calibration matrix."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:26`: unproven. No check was traced that refuses a broken or non-finite `intrinsic`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:26`: a data member of `IPerspective`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:51` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IPerspective.pose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:29`: Its doc comment says: "From the subject to the camera."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:29`: unproven. No check was traced that refuses a broken or non-finite `pose`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:29`: a data member of `IPerspective`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:52` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IPerspective.free

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:32`: Its doc comment says: "What the fit may change from its given value."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:32`: unproven. No check was traced that refuses a broken or non-finite `free`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:32`: a data member of `IPerspective`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:49` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IParallel.type

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:37`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:37`: unproven. No check was traced that refuses a broken or non-finite `type`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:37`: a data member of `IParallel`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:110` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IParallel.rotation

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:40`: Its doc comment says: "Row-major rotation from the subject to the camera."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:40`: unproven. No check was traced that refuses a broken or non-finite `rotation`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:40`: a data member of `IParallel`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:110` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IParallel.scale

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:47`: Its doc comment says: "Pixels per unit of the subject."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:47`: unproven. No check was traced that refuses a broken or non-finite `scale`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:47`: a data member of `IParallel`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:110` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IParallel.offset

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:50`: Its doc comment says: "Pixel of the subject's origin."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:50`: unproven. No check was traced that refuses a broken or non-finite `offset`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:50`: a data member of `IParallel`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:110` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IParallel.free

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:53`: Its doc comment says: "What the fit may change from its given value."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:53`: unproven. No check was traced that refuses a broken or non-finite `free`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:53`: a data member of `IParallel`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:110` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.ILandmark.name

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:57`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:57`: unproven. No check was traced that refuses a broken or non-finite `name`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:57`: a data member of `ILandmark`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:55` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.ILandmark.pixel

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:58`: this numeric member has no doc comment, so neither its unit nor its source is named. Repair: document both.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:58`: unproven. No check was traced that refuses a broken or non-finite `pixel`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:58`: a data member of `ILandmark`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:60` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.ILandmark.deviationPx

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:65`: Its doc comment says: "Standard deviation of each coordinate in pixels." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:65`: unproven. No check was traced that refuses a broken or non-finite `deviationPx`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:65`: a data member of `ILandmark`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:60` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IOutline.points

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:70`: Its doc comment says: "Points along the edge, in any order. Leave out parts that something else hides."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:70`: unproven. No check was traced that refuses a broken or non-finite `points`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:70`: a data member of `IOutline`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:149` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectView.ts#IPhotoSubjectView.IOutline.deviationPx

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectView.ts:77`: Its doc comment says: "Standard deviation across the edge in pixels." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectView.ts:77`: unproven. No check was traced that refuses a broken or non-finite `deviationPx`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectView.ts:77`: a data member of `IOutline`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:60` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
