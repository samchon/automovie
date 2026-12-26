# src/geometry/AutoMovieRecoveryChartSurface.ts#AutoMovieRecoveryChartSurface.fit

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryChartSurface.ts:32` hands the work to `fitRecoveryChartSurface`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-fitting/fitRecoveryChartSurface.ts:61`, `4` at `src/internal/chart-fitting/fitRecoveryChartSurface.ts:71`, `180` at `src/internal/mesh-measurement/measureRecoveryTurnDegrees.ts:19`, `64` at `src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts:362` was not traced to them across 39 files and 6974 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryChartSurface.ts:32` hands the work to `fitRecoveryChartSurface`. Its chain reaches parts that accept broken input: `src/internal/chart-fitting/createRecoveryChartPhysicalJet.ts:29-174`: every guard is a comparison that `NaN` passes, so `NaN` points or length return success with `NaN` directions (repair: require finite points, parameters, bounds and length); `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:63-141`: a `NaN` target or directional weight yields a successful `NaN` row (repair: require finite targets and weights); `src/internal/chart-constraints/relateRecoveryChartControls.ts:106-155`: `NaN` weights and fixed points pass the `Infinity` checks and return success with `NaN` expressions (repair: require finite weights, points and count). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryChartSurface.ts:32` hands the work to `fitRecoveryChartSurface`. A search of its chain (39 files and 6974 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryChartSurface.ts:32` hands the work to `fitRecoveryChartSurface`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/fitRecoveryChartSurface.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
