# src/geometry/AutoMovieRecoveryScalarIndex.ts#AutoMovieRecoveryScalarIndex.create

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryScalarIndex.ts:23` hands the work to `createRecoveryScalarIndex`. No file of its chain (1 files and 72 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryScalarIndex.ts:23` hands the work to `createRecoveryScalarIndex`. `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryScalarIndex.ts:23` hands the work to `createRecoveryScalarIndex`. A search of its chain (1 files and 72 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryScalarIndex.ts:23` hands the work to `createRecoveryScalarIndex`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/scalar-intervals/createRecoveryScalarIndex.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
