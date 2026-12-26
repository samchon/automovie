# src/photo/fit/IPhotoFaceFit.ts#IPhotoFaceFit.head

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/IPhotoFaceFit.ts:7`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/IPhotoFaceFit.ts:7`: unproven. No check was traced that refuses a broken or non-finite `head`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/IPhotoFaceFit.ts:7`: a data member of `IPhotoFaceFit`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/fitPhotoFace.test.ts:37` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
