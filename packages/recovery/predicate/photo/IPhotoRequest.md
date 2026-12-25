# src/photo/IPhotoRequest.ts#IPhotoRequest.confirm

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRequest.ts:15` declares it. The host implements it; the declaration states what confirmation returns.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRequest.ts:15` declares it. Unproven. What the library does when a host implementation returns non-finite or malformed data was not traced for this method. Repair: check the returned data and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRequest.ts:15` declares it. A search of its chain (no further implementation file) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`recover.test.ts` supplies confirmations that accept, refuse and abort, and asserts that no later read happens. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoRequest.ts#IPhotoRequest.images

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRequest.ts:8`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRequest.ts:8`: unproven. No check was traced that refuses a broken or non-finite `images`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRequest.ts:8`: a data member of `IPhotoRequest`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:14` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoRequest.ts#IPhotoRequest.reader

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRequest.ts:10`: Its doc comment says: "Recovery opens and closes its own session unless a reader is supplied."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRequest.ts:10`: unproven. No check was traced that refuses a broken or non-finite `reader`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRequest.ts:10`: a data member of `IPhotoRequest`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:18` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/IPhotoRequest.ts#IPhotoRequest.models

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRequest.ts:12`: Its doc comment says: "Same-origin model directory for the built-in reader."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRequest.ts:12`: unproven. No check was traced that refuses a broken or non-finite `models`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRequest.ts:12`: a data member of `IPhotoRequest`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/IPhotoRequest.ts:12`: the public tests of this type (`src/photo/recover.test.ts`) never name `models`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/IPhotoRequest.ts#IPhotoRequest.signal

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/IPhotoRequest.ts:13`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/IPhotoRequest.ts:13`: unproven. No check was traced that refuses a broken or non-finite `signal`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/IPhotoRequest.ts:13`: a data member of `IPhotoRequest`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/recover.test.ts:130` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
