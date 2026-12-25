# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.scale

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:8`: Its doc comment says: "Measured scale, assumed known length or no usable scale."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:8`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:63`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:8`: a data member of `IPhotoFitEvidence`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:63` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.fields

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:11`: Its doc comment says: "Measured fields, then omitted ones."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:11`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:30`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:11`: a data member of `IPhotoFitEvidence`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:30` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.document

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:14`: Its doc comment says: "Save separately from the parameters. Contains no picture, marks, pose or pixel scale."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:14`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:28`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:14`: a data member of `IPhotoFitEvidence`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:28` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.findings

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:17`: Its doc comment says: "Fields of an earlier form that the present parameters no longer have."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:17`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:62`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:17`: a data member of `IPhotoFitEvidence`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:62` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.IField.field

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:23`: Its doc comment says: "Path in the parameters."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:23`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:19`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:23`: a data member of `IField`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:19` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.IField.source

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:26`: Its doc comment says: "`projection`, `corrected` or the reason of an omission."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:26`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:53`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:26`: a data member of `IField`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:53` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.IField.dependsOn

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:29`: Its doc comment says: "Paths whose values the field was derived from, such as an assumed length."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:29`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:65`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:29`: a data member of `IField`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:65` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.ISubject.parameters

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:34`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:34`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:15`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:34`: a data member of `ISubject`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:15` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.ISubject.identity

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:35`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:35`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:15`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:35`: a data member of `ISubject`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:15` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.IFit.fit

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:40`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:40`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:26`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:40`: a data member of `IFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:26` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitEvidence.ts#IPhotoFitEvidence.IFit.parameters

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitEvidence.ts:41`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitEvidence.ts:41`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`recordFit.test.ts`, `fitPhotoFace.test.ts`); this member is read at `src/photo/recordFit.test.ts:15`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitEvidence.ts:41`: a data member of `IFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recordFit.test.ts:15` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
