# src/photo/IPhotoNeutralViews.ts#IPhotoNeutralViews.views

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoNeutralViews.ts:10`: Its doc comment says: "Distinct additional photos in descending preference."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoNeutralViews.ts:10`: unproven. No check was traced that refuses a broken or non-finite `views`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoNeutralViews.ts:10`: a data member of `IPhotoNeutralViews`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:114` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoNeutralViews.ts#IPhotoNeutralViews.tolerance

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoNeutralViews.ts:16`: Its doc comment says: "Maximum spread in millimetres for each shared estimate, including cheek width."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoNeutralViews.ts:16`: unproven. No check was traced that refuses a broken or non-finite `tolerance`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoNeutralViews.ts:16`: a data member of `IPhotoNeutralViews`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:114` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoNeutralViews.ts#IPhotoNeutralViews.IView.index

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoNeutralViews.ts:22`: Its doc comment says: "Zero-based front photo index."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoNeutralViews.ts:22`: unproven. No check was traced that refuses a broken or non-finite `index`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoNeutralViews.ts:22`: a data member of `IView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:114` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoNeutralViews.ts#IPhotoNeutralViews.IView.region

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoNeutralViews.ts:23`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoNeutralViews.ts:23`: unproven. No check was traced that refuses a broken or non-finite `region`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoNeutralViews.ts:23`: a data member of `IView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:114` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
