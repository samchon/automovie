# src/photo/IPhotoRecovery.ts#IPhotoRecovery.parameters

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRecovery.ts:11`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRecovery.ts:11`: unproven. No check was traced that refuses a broken or non-finite `parameters`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRecovery.ts:11`: it carries Human parameters and head fields, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:45` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoRecovery.ts#IPhotoRecovery.measurement

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRecovery.ts:12`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRecovery.ts:12`: unproven. No check was traced that refuses a broken or non-finite `measurement`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRecovery.ts:12`: it carries Human parameters and head fields, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:45` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoRecovery.ts#IPhotoRecovery.views

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRecovery.ts:13`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRecovery.ts:13`: unproven. No check was traced that refuses a broken or non-finite `views`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRecovery.ts:13`: it carries Human parameters and head fields, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:84` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoRecovery.ts#IPhotoRecovery.face

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRecovery.ts:16`: Its doc comment says: "Changed head fields in portrait preference order, then fit order."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRecovery.ts:16`: unproven. No check was traced that refuses a broken or non-finite `face`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRecovery.ts:16`: it carries Human parameters and head fields, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:45` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoRecovery.ts#IPhotoRecovery.faceSources

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRecovery.ts:19`: Its doc comment says: "Source photo index by estimated field when using additional neutral views."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRecovery.ts:19`: unproven. No check was traced that refuses a broken or non-finite `faceSources`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRecovery.ts:19`: it carries Human parameters and head fields, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:238` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoRecovery.ts#IPhotoRecovery.faceFindings

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRecovery.ts:22`: Its doc comment says: "Selected portrait findings and fields still omitted after all views."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRecovery.ts:22`: unproven. No check was traced that refuses a broken or non-finite `faceFindings`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRecovery.ts:22`: it carries Human parameters and head fields, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:45` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
