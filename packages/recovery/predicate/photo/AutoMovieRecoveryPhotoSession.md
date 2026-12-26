# src/photo/AutoMovieRecoveryPhotoSession.ts#AutoMovieRecoveryPhotoSession.prototype.close

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoSession.ts:36` declares it. No file of its chain (no further implementation file) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoSession.ts:36` declares it. Unproven. The chain (no further implementation file) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoSession.ts:36` declares it. A search of its chain (no further implementation file) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoSession.ts:36` declares it. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoSession.ts#AutoMovieRecoveryPhotoSession.prototype.read

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoSession.ts:52` hands the work to `PhotoDetector`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1024` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:13`, `1024` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:13`, `140772` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:37`, `4194304` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:42` was not traced to them across 12 files and 632 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoSession.ts:52` hands the work to `PhotoDetector`. `AutoMovieRecoveryPhotoSession.test.ts` asserts a typed failure for no backend, a refused model, a concurrent read and a stated byte limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoSession.ts:52` hands the work to `PhotoDetector`. A search of its chain (12 files and 632 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`AutoMovieRecoveryPhotoSession.test.ts` varies backends, limits and concurrent reads and asserts each failure. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
