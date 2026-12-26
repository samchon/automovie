# src/photo/IPhotoPartPose.ts#IPhotoPartPose.yaw

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartPose.ts:12`: Its doc comment says: "Turn toward the part's left, the image right of an unmirrored photo."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartPose.ts:12`: unproven. No check was traced that refuses a broken or non-finite `yaw`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartPose.ts:12`: a data member of `IPhotoPartPose`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:26` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartPose.ts#IPhotoPartPose.pitch

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartPose.ts:20`: Its doc comment says: "Turn raising the front."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartPose.ts:20`: unproven. No check was traced that refuses a broken or non-finite `pitch`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartPose.ts:20`: a data member of `IPhotoPartPose`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:26` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoPartPose.ts#IPhotoPartPose.roll

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoPartPose.ts:28`: Its doc comment says: "Counterclockwise turn in the photo."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoPartPose.ts:28`: unproven. No check was traced that refuses a broken or non-finite `roll`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoPartPose.ts:28`: a data member of `IPhotoPartPose`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/measurePart.test.ts:26` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
