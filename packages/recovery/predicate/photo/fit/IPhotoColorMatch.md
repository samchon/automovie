# src/photo/fit/IPhotoColorMatch.ts#IPhotoColorMatch.pixel

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IPhotoColorMatch.ts:4`: Its doc comment says: "Observed sRGB colour as `#rrggbb`."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IPhotoColorMatch.ts:4`: unproven. No check was traced that refuses a broken or non-finite `pixel`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IPhotoColorMatch.ts:4`: a data member of `IPhotoColorMatch`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/preparePhotoColorMatcher.test.ts:22` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/fit/IPhotoColorMatch.ts#IPhotoColorMatch.color

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IPhotoColorMatch.ts:7`: Its doc comment says: "Name of the nearest palette colour."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IPhotoColorMatch.ts:7`: unproven. No check was traced that refuses a broken or non-finite `color`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IPhotoColorMatch.ts:7`: a data member of `IPhotoColorMatch`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/preparePhotoColorMatcher.test.ts:23` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/fit/IPhotoColorMatch.ts#IPhotoColorMatch.hex

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IPhotoColorMatch.ts:10`: Its doc comment says: "The palette's own notation of that colour."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IPhotoColorMatch.ts:10`: unproven. No check was traced that refuses a broken or non-finite `hex`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IPhotoColorMatch.ts:10`: a data member of `IPhotoColorMatch`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/preparePhotoColorMatcher.test.ts:23` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/fit/IPhotoColorMatch.ts#IPhotoColorMatch.distance

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IPhotoColorMatch.ts:16`: Its doc comment says: "Euclidean Oklab distance between both colours. Black and white are 1 apart. The nearest colour can still be far from the pixel."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IPhotoColorMatch.ts:16`: unproven. No check was traced that refuses a broken or non-finite `distance`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IPhotoColorMatch.ts:16`: a data member of `IPhotoColorMatch`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/preparePhotoColorMatcher.test.ts:23` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
