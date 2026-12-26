# src/reconstruction/AutoMovieRecoveryOpenContinuation.ts#AutoMovieRecoveryOpenContinuation.observe

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryOpenContinuation.ts:31` hands the work to `observeRecoveryOpenContinuation`. Unproven. Some files of the chain cite works, but the origin of numbers such as `2_000_000` at `src/internal/section-connectivity/observeRecoveryOpenContinuation.ts:206`, `4` at `src/internal/mesh-measurement/createRecoveryPlaneFrame.ts:46`, `8` at `src/internal/mesh-measurement/settleRecoveryHeights.ts:21`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:213` was not traced to them across 22 files and 2801 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryOpenContinuation.ts:31` hands the work to `observeRecoveryOpenContinuation`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryOpenContinuation.ts:31` hands the work to `observeRecoveryOpenContinuation`. A search of its chain (22 files and 2801 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryOpenContinuation.ts:31` hands the work to `observeRecoveryOpenContinuation`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/observeRecoveryOpenContinuation.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/reconstruction/AutoMovieRecoveryOpenContinuation.ts#AutoMovieRecoveryOpenContinuation.prepareSlabGraph

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/reconstruction/AutoMovieRecoveryOpenContinuation.ts:46` hands the work to `AutoMovieRecoveryOpenSlabGraph`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:213`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:215`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:216`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:218` was not traced to them across 9 files and 1038 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/reconstruction/AutoMovieRecoveryOpenContinuation.ts:46` hands the work to `AutoMovieRecoveryOpenSlabGraph`. Unproven. The chain (9 files and 1038 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/reconstruction/AutoMovieRecoveryOpenContinuation.ts:46` hands the work to `AutoMovieRecoveryOpenSlabGraph`. A search of its chain (9 files and 1038 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/reconstruction/AutoMovieRecoveryOpenContinuation.ts:46` hands the work to `AutoMovieRecoveryOpenSlabGraph`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
