# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.values

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:6`: Its doc comment says: "One value for each parameter, in the order of the model."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:6`: `fitSubject` names what cannot be compared and leaves unfixed values `unresolved` with `null` deviation; `fitSubject.test.ts` asserts this and reads the member at `src/photo/fitSubject.test.ts:66`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:6`: a data member of `IPhotoSubjectFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:66` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.parameters

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:9`: Its doc comment says: "What the photos say about each parameter, in the same order."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:9`: `fitSubject` names what cannot be compared and leaves unfixed values `unresolved` with `null` deviation; `fitSubject.test.ts` asserts this and reads the member at `src/photo/fitSubject.test.ts:27`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:9`: a data member of `IPhotoSubjectFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:27` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.cameras

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:12`: Its doc comment says: "The cameras, with every free value fitted."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:12`: `fitSubject` names what cannot be compared and leaves unfixed values `unresolved` with `null` deviation; `fitSubject.test.ts` asserts this and reads the member at `src/photo/fitSubject.test.ts:79`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:12`: a data member of `IPhotoSubjectFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:79` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.residuals

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:15`: Its doc comment says: "Remaining differences, in the order of the photos and then of the lengths."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:15`: unproven. No check was traced that refuses a broken or non-finite `residuals`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:15`: a data member of `IPhotoSubjectFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoSubjectFit.ts:15`: the public tests of this type (`src/photo/fitSubject.test.ts`, `src/photo/measureSubject.test.ts`) never name `residuals`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.converged

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:21`: Its doc comment says: "Whether the search came to rest. When false, more iterations or a nearer start can still improve the values."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:21`: `fitSubject` names what cannot be compared and leaves unfixed values `unresolved` with `null` deviation; `fitSubject.test.ts` asserts this and reads the member at `src/photo/fitSubject.test.ts:71`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:21`: a data member of `IPhotoSubjectFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:71` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.iterations

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:29`: Its doc comment says: "Trial steps taken."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:29`: unproven. No check was traced that refuses a broken or non-finite `iterations`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:29`: a data member of `IPhotoSubjectFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoSubjectFit.ts:29`: the public tests of this type (`src/photo/fitSubject.test.ts`, `src/photo/measureSubject.test.ts`) never name `iterations`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.IParameter.path

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:34`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:34`: `fitSubject` names what cannot be compared and leaves unfixed values `unresolved` with `null` deviation; `fitSubject.test.ts` asserts this and reads the member at `src/photo/fitSubject.test.ts:27`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:34`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:27` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.IParameter.value

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:35`: The value has no doc comment naming its unit. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:35`: `fitSubject` names what cannot be compared and leaves unfixed values `unresolved` with `null` deviation; `fitSubject.test.ts` asserts this and reads the member at `src/photo/fitSubject.test.ts:101`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:35`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:101` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.IParameter.source

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:45`: Its doc comment says: "Where the value comes from. - `measured`: more from the photos than from the prior. - `prior`: more from the prior. - `limit`: the photos pull it beyond a limit, where it stopped. - `unresolved`: noth…"

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:45`: `fitSubject` names what cannot be compared and leaves unfixed values `unresolved` with `null` deviation; `fitSubject.test.ts` asserts this and reads the member at `src/photo/fitSubject.test.ts:73`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:45`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:73` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.IParameter.deviation

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:48`: Its doc comment says: "Standard deviation for the stated deviations of the marks, or null for `limit` and `unresolved`."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:48`: `fitSubject` names what cannot be compared and leaves unfixed values `unresolved` with `null` deviation; `fitSubject.test.ts` asserts this and reads the member at `src/photo/fitSubject.test.ts:101`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:48`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:101` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.IParameter.share

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:54`: Its doc comment says: "Share of the value that the photos and lengths determine, about 1 without a prior and 0 where only the prior speaks. Null like the deviation."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:54`: `fitSubject` names what cannot be compared and leaves unfixed values `unresolved` with `null` deviation; `fitSubject.test.ts` asserts this and reads the member at `src/photo/fitSubject.test.ts:73`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:54`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:73` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.IParameter.ratio

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:60`: Its doc comment says: "For an unresolved parameter, its ratio to another one where the photos fix that, as they do without any known size."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:60`: `fitSubject` names what cannot be compared and leaves unfixed values `unresolved` with `null` deviation; `fitSubject.test.ts` asserts this and reads the member at `src/photo/fitSubject.test.ts:115`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:60`: a data member of `IParameter`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fitSubject.test.ts:115` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.IResidual.view

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:65`: Its doc comment says: "Zero-based photo, or null for a length."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:65`: unproven. No check was traced that refuses a broken or non-finite `view`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:65`: a data member of `IResidual`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoSubjectFit.ts:65`: the public tests of this type (`src/photo/fitSubject.test.ts`, `src/photo/measureSubject.test.ts`) never name `view`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.IResidual.name

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:68`: Its doc comment says: "Name of the landmark, `from` and `to` of a length, or null for an outline."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:68`: unproven. No check was traced that refuses a broken or non-finite `name`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:68`: a data member of `IResidual`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoSubjectFit.ts:68`: the public tests of this type (`src/photo/fitSubject.test.ts`, `src/photo/measureSubject.test.ts`) never name `name`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.IResidual.error

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:76`: Its doc comment says: "Pixels, or the unit of the shape for a length. For an outline, the root mean square over its points."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:76`: unproven. No check was traced that refuses a broken or non-finite `error`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:76`: a data member of `IResidual`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoSubjectFit.ts:76`: the public tests of this type (`src/photo/fitSubject.test.ts`, `src/photo/measureSubject.test.ts`) never name `error`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoSubjectFit.ts#IPhotoSubjectFit.IResidual.deviations

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoSubjectFit.ts:79`: Its doc comment says: "The same in stated standard deviations."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoSubjectFit.ts:79`: unproven. No check was traced that refuses a broken or non-finite `deviations`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoSubjectFit.ts:79`: a data member of `IResidual`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoSubjectFit.ts:79`: the public tests of this type (`src/photo/fitSubject.test.ts`, `src/photo/measureSubject.test.ts`) never name `deviations`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
