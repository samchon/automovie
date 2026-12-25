# src/photo/IPhotoComparison.ts#IPhotoComparison.view

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoComparison.ts:4`: Its doc comment says: "Index of the source view."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoComparison.ts:4`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`compareMarks.test.ts`, `compareSurface.test.ts`, `measureSubject.test.ts`); this member is read at `src/photo/compareMarks.test.ts:46`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoComparison.ts:4`: a data member of `IPhotoComparison`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:46` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoComparison.ts#IPhotoComparison.field

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoComparison.ts:6`: Its doc comment says: "Physical measure that produced this projection, or the section of an oblique width."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoComparison.ts:6`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`compareMarks.test.ts`, `compareSurface.test.ts`, `measureSubject.test.ts`); this member is read at `src/photo/compareMarks.test.ts:71`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoComparison.ts:6`: a data member of `IPhotoComparison`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:71` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoComparison.ts#IPhotoComparison.scale

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoComparison.ts:12`: Its doc comment says: "What scales the photo: its own `reference`, the name of an observed measure, or `relative`. Relative comparisons use the model's own scale measure and provide no metric evidence."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoComparison.ts:12`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`compareMarks.test.ts`, `compareSurface.test.ts`, `measureSubject.test.ts`); this member is read at `src/photo/compareMarks.test.ts:85`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoComparison.ts:12`: a data member of `IPhotoComparison`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:85` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoComparison.ts#IPhotoComparison.scaleSource

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoComparison.ts:14`: Its doc comment says: "For a scale from an observed measure only. Measured uses other scaled views, provided uses the caller's fixed length."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoComparison.ts:14`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`compareMarks.test.ts`, `compareSurface.test.ts`, `measureSubject.test.ts`); this member is read at `src/photo/compareMarks.test.ts:143`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoComparison.ts:14`: a data member of `IPhotoComparison`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:143` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoComparison.ts#IPhotoComparison.observed

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoComparison.ts:16`: The unit of the span is not stated; it changes with the photo's scale. Its doc comment says: "Confirmed image span." Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoComparison.ts:16`: unproven. No check was traced that refuses a broken or non-finite `observed`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoComparison.ts:16`: a data member of `IPhotoComparison`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoComparison.ts:16`: the public tests of this type (`src/photo/compareMarks.test.ts`, `src/photo/compareSurface.test.ts`, `src/photo/measureSubject.test.ts`) never name `observed`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoComparison.ts#IPhotoComparison.projected

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoComparison.ts:18`: The unit of the span is not stated; it changes with the photo's scale. Its doc comment says: "Span predicted by the current model." Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoComparison.ts:18`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`compareMarks.test.ts`, `compareSurface.test.ts`, `measureSubject.test.ts`); this member is read at `src/photo/compareMarks.test.ts:93`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoComparison.ts:18`: a data member of `IPhotoComparison`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:93` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoComparison.ts#IPhotoComparison.upperBound

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoComparison.ts:20`: The unit of the span is not stated. Its doc comment says: "Maximum span including both edge allowances, or null for a direct measurement." Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoComparison.ts:20`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`compareMarks.test.ts`, `compareSurface.test.ts`, `measureSubject.test.ts`); this member is read at `src/photo/compareMarks.test.ts:47`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoComparison.ts:20`: a data member of `IPhotoComparison`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:47` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoComparison.ts#IPhotoComparison.residual

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoComparison.ts:22`: The unit of the difference is not stated. Its doc comment says: "Projected minus observed span, or only the positive excess over an envelope." Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoComparison.ts:22`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`compareMarks.test.ts`, `compareSurface.test.ts`, `measureSubject.test.ts`); this member is read at `src/photo/compareMarks.test.ts:48`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoComparison.ts:22`: a data member of `IPhotoComparison`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:48` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoComparison.ts#IPhotoComparison.rowResidual

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoComparison.ts:28`: Its doc comment says: "Projected minus marked section row in pixels, positive downward. Null unless the section has a defined landmark, the photo marks the other end of a distance to it and the model supplies that distance."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoComparison.ts:28`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`compareMarks.test.ts`, `compareSurface.test.ts`, `measureSubject.test.ts`); this member is read at `src/photo/compareMarks.test.ts:73`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoComparison.ts:28`: a data member of `IPhotoComparison`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:73` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoComparison.ts#IPhotoComparison.minimumShift

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoComparison.ts:34`: The unit of the displacement is not stated. Its doc comment says: "Minimum maximum displacement of a marked endpoint for this pair alone. Includes the pixel reference endpoints. Physical reference lengths are fixed. This lower bound does not include perspective, pose…" Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoComparison.ts:34`: its producer answers a broken input by a path-named finding or `null` instead of a record, which the public tests assert (`compareMarks.test.ts`, `compareSurface.test.ts`, `measureSubject.test.ts`); this member is read at `src/photo/compareMarks.test.ts:89`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoComparison.ts:34`: a data member of `IPhotoComparison`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/compareMarks.test.ts:89` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
