# src/fitting/AutoMovieRecoveryChartFit.ts#AutoMovieRecoveryChartFit.fit

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/fitting/AutoMovieRecoveryChartFit.ts:25` hands the work to `fitRecoveryChart`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35`, `180` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:36` was not traced to them across 22 files and 3054 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/fitting/AutoMovieRecoveryChartFit.ts:25` hands the work to `fitRecoveryChart`. Its chain reaches parts that accept broken input: `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:63-141`: a `NaN` target or directional weight yields a successful `NaN` row (repair: require finite targets and weights); `src/internal/chart-constraints/relateRecoveryChartControls.ts:106-155`: `NaN` weights and fixed points pass the `Infinity` checks and return success with `NaN` expressions (repair: require finite weights, points and count). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/fitting/AutoMovieRecoveryChartFit.ts:25` hands the work to `fitRecoveryChart`. A search of its chain (22 files and 3054 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/fitting/AutoMovieRecoveryChartFit.ts:25` hands the work to `fitRecoveryChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/fitRecoveryChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
