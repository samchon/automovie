# src/photo/fit/IPhotoProfileView.ts#IPhotoProfileView.type

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IPhotoProfileView.ts:11`: Its doc comment says: "The view's name in the silhouette model, such as `front` or `side`. The model has no widths for another direction, so a rotation is skipped."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IPhotoProfileView.ts:11`: unproven. No check was traced that refuses a broken or non-finite `type`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IPhotoProfileView.ts:11`: a data member of `IPhotoProfileView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/fitPhotoProfile.test.ts:28` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/fit/IPhotoProfileView.ts#IPhotoProfileView.marks

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IPhotoProfileView.ts:12`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IPhotoProfileView.ts:12`: unproven. No check was traced that refuses a broken or non-finite `marks`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IPhotoProfileView.ts:12`: a data member of `IPhotoProfileView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/fitPhotoProfile.test.ts:16` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/fit/IPhotoProfileView.ts#IPhotoProfileView.silhouette

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IPhotoProfileView.ts:13`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IPhotoProfileView.ts:13`: unproven. No check was traced that refuses a broken or non-finite `silhouette`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IPhotoProfileView.ts:13`: a data member of `IPhotoProfileView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/fitPhotoProfile.test.ts:28` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
