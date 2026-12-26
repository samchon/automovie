# src/geometry/AutoMovieRecoveryChartMap.ts#AutoMovieRecoveryChartMap.parameterize

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryChartMap.ts:24` hands the work to `parameterizeRecoveryChart`. Unproven. Some files of the chain cite works, but the origin of numbers such as `0.001` at `src/internal/chart-topology/parameterizeRecoveryChart.ts:22`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 7 files and 566 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryChartMap.ts:24` hands the work to `parameterizeRecoveryChart`. Unproven. The chain (7 files and 566 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryChartMap.ts:24` hands the work to `parameterizeRecoveryChart`. A search of its chain (7 files and 566 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryChartMap.ts:24` hands the work to `parameterizeRecoveryChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/parameterizeRecoveryChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
