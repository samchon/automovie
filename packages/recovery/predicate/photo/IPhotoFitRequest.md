# src/photo/IPhotoFitRequest.ts#IPhotoFitRequest.views

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitRequest.ts:8`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitRequest.ts:8`: unproven. No check was traced that refuses a broken or non-finite `views`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitRequest.ts:8`: `fit` takes this request to Human parameters, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit.heldOut.test.ts:77` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitRequest.ts#IPhotoFitRequest.baseline

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitRequest.ts:9`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitRequest.ts:9`: unproven. No check was traced that refuses a broken or non-finite `baseline`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitRequest.ts:9`: `fit` takes this request to Human parameters, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit.heldOut.test.ts:75` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitRequest.ts#IPhotoFitRequest.appearance

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitRequest.ts:10`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitRequest.ts:10`: unproven. No check was traced that refuses a broken or non-finite `appearance`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitRequest.ts:10`: `fit` takes this request to Human parameters, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoFitRequest.ts:10`: the public tests of this type (`src/photo/fit.heldOut.test.ts`, `src/photo/fit.regeneration.test.ts`) never name `appearance`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoFitRequest.ts#IPhotoFitRequest.stature

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitRequest.ts:12`: Its doc comment says: "Known height in millimetres. Omit for reference scaling or ratios."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitRequest.ts:12`: unproven. No check was traced that refuses a broken or non-finite `stature`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitRequest.ts:12`: `fit` takes this request to Human parameters, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit.regeneration.test.ts:30` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoFitRequest.ts#IPhotoFitRequest.portrait

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoFitRequest.ts:14`: Its doc comment says: "Select a portrait to apply estimates. Otherwise keep the baseline head."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoFitRequest.ts:14`: unproven. No check was traced that refuses a broken or non-finite `portrait`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoFitRequest.ts:14`: `fit` takes this request to Human parameters, while the type name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit.heldOut.test.ts:76` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
