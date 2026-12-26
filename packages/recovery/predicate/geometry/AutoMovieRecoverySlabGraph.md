# src/geometry/AutoMovieRecoverySlabGraph.ts#AutoMovieRecoverySlabGraph.observe

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoverySlabGraph.ts:27` hands the work to `observeRecoverySlabGraph`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:213`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:215`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:216`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:218`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoverySlabGraph.ts:27` hands the work to `observeRecoverySlabGraph`. Unproven. The chain (5 files and 444 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoverySlabGraph.ts:27` hands the work to `observeRecoverySlabGraph`. A search of its chain (5 files and 444 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoverySlabGraph.ts:27` hands the work to `observeRecoverySlabGraph`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoverySlabGraph.ts#AutoMovieRecoverySlabGraph.prepare

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoverySlabGraph.ts:44` hands the work to `prepareRecoverySlabGraph`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:213`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:215`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:216`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:218`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoverySlabGraph.ts:44` hands the work to `prepareRecoverySlabGraph`. Unproven. The chain (4 files and 426 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoverySlabGraph.ts:44` hands the work to `prepareRecoverySlabGraph`. A search of its chain (4 files and 426 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoverySlabGraph.ts:44` hands the work to `prepareRecoverySlabGraph`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/prepareRecoverySlabGraph.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
