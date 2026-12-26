# src/photo/IPhotoObservation.ts#IPhotoObservation.face

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoObservation.ts:6`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoObservation.ts:6`: unproven. No check was traced that refuses a broken or non-finite `face`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoObservation.ts:6`: it fixes a face reading into a type whose name states no subject, and no caller can replace that subject. Repair: name the subject or take its declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:26` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
