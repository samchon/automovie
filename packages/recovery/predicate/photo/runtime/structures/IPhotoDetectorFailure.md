# src/photo/runtime/structures/IPhotoDetectorFailure.ts#IPhotoDetectorFailure.success

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorFailure.ts:11`: Its doc comment says: "Failure discriminant."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorFailure.ts:11`: it is the typed failure itself, which the session returns instead of a detection, as `AutoMovieRecoveryPhotoSession.test.ts` asserts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorFailure.ts:11`: a data member of `IPhotoDetectorFailure`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/AutoMovieRecoveryPhotoSession.test.ts:31` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/runtime/structures/IPhotoDetectorFailure.ts#IPhotoDetectorFailure.reason

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorFailure.ts:14`: Its doc comment says: "What failed."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorFailure.ts:14`: it is the typed failure itself, which the session returns instead of a detection, as `AutoMovieRecoveryPhotoSession.test.ts` asserts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorFailure.ts:14`: a data member of `IPhotoDetectorFailure`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/AutoMovieRecoveryPhotoSession.test.ts:31` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/runtime/structures/IPhotoDetectorFailure.ts#IPhotoDetectorFailure.message

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/structures/IPhotoDetectorFailure.ts:17`: Its doc comment says: "A sentence describing the failure."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/structures/IPhotoDetectorFailure.ts:17`: it is the typed failure itself, which the session returns instead of a detection, as `AutoMovieRecoveryPhotoSession.test.ts` asserts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/structures/IPhotoDetectorFailure.ts:17`: a data member of `IPhotoDetectorFailure`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/AutoMovieRecoveryPhotoSession.test.ts:31` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
