# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.evaluate

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:25` declares it. The host implements it; the declaration states the shape it returns for parameter values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:25` declares it. Unproven. What the library does when a host implementation returns non-finite or malformed data was not traced for this method. Repair: check the returned data and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:25` declares it. A search of its chain (no further implementation file) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`fitSubject.test.ts` supplies models of different subjects and checks the fitted sizes and their failures. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.parameters

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:8`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:8`: unproven. No check was traced that refuses a broken or non-finite `parameters`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:8`: a data member of `IPhotoSubjectModel`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:27` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.priorCovariance

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:15`: Its doc comment says: "Joint covariance of the parameters that have a prior, in their order and units. Replaces the single deviations, for a population whose measures vary together."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:15`: unproven. No check was traced that refuses a broken or non-finite `priorCovariance`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:15`: a data member of `IPhotoSubjectModel`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:182` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.IParameter.path

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:35`: Its doc comment says: "Name of the parameter in its document."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:35`: unproven. No check was traced that refuses a broken or non-finite `path`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:35`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:27` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.IParameter.start

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:38`: Its doc comment says: "Where the search starts."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:38`: unproven. No check was traced that refuses a broken or non-finite `start`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:38`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:25` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.IParameter.minimum

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:41`: Its doc comment says: "Smallest allowed value. Omit for none."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:41`: unproven. No check was traced that refuses a broken or non-finite `minimum`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:41`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:28` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.IParameter.maximum

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:44`: Its doc comment says: "Largest allowed value. Omit for none."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:44`: unproven. No check was traced that refuses a broken or non-finite `maximum`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:44`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:28` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.IParameter.step

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:52`: Its doc comment says: "Smallest change that matters, in the parameter's unit. The search takes its derivatives on this scale."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:52`: unproven. No check was traced that refuses a broken or non-finite `step`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:52`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:28` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.IParameter.prior

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:55`: Its doc comment says: "What is known before any photo, such as a population's mean."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:55`: unproven. No check was traced that refuses a broken or non-finite `prior`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:55`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:25` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.IShape.landmarks

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:70`: Its doc comment says: "Named points in the unit of the cameras."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:70`: unproven. No check was traced that refuses a broken or non-finite `landmarks`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:70`: a data member of `IShape`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:31` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectModel.ts#IPhotoSubjectModel.IShape.surface

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectModel.ts:73`: Its doc comment says: "Triangles in the same unit, for outlines. Keep `indices` the same array while the topology is the same."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectModel.ts:73`: unproven. No check was traced that refuses a broken or non-finite `surface`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectModel.ts:73`: a data member of `IShape`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:38` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
