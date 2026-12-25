# src/observation/AutoMovieRecoveryOrderedLineage.ts#AutoMovieRecoveryOrderedLineage.observeCuts

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryOrderedLineage.ts:30` hands the work to `AutoMovieRecoveryShape`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-boundaries/prepareRecoveryChartLeafBoundary.ts:69`, `180` at `src/internal/chart-boundaries/prepareRecoveryDiskBoundary.ts:53`, `180` at `src/internal/chart-boundaries/prepareRecoveryDiskBoundary.ts:53`, `53` at `src/internal/chart-boundaries/prepareRecoveryDiskBoundary.ts:152` was not traced to them across 71 files and 8316 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryOrderedLineage.ts:30` hands the work to `AutoMovieRecoveryShape`. Its chain reaches parts that accept broken input: `src/internal/chart-boundaries/refineRecoveryChartBoundaryChords.ts:73-78`: the midpoint check refuses only `Infinity`, so `NaN` vertices pass (repair: require finite vertices); `src/internal/chart-topology/measureRecoveryChartFace.ts:32`: `areaMm2 <= 0` lets a `NaN` area through (repair: require a finite positive area); `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryOrderedLineage.ts:30` hands the work to `AutoMovieRecoveryShape`. A search of its chain (71 files and 8316 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryOrderedLineage.ts:30` hands the work to `AutoMovieRecoveryShape`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryOrderedLineage.ts#AutoMovieRecoveryOrderedLineage.bindSavedFits

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryOrderedLineage.ts:43` hands the work to `bindRecoverySavedFits`. Unproven. Some files of the chain cite works, but the origin of numbers such as `180` at `src/internal/section-connectivity/bindRecoverySavedFits.ts:165`, `4` at `src/internal/mesh-measurement/createRecoveryPlaneFrame.ts:46`, `64` at `src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts:362`, `64` at `src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts:452` was not traced to them across 23 files and 2301 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryOrderedLineage.ts:43` hands the work to `bindRecoverySavedFits`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range); `src/internal/curve-conversion/convertRecoveryCurve.ts:36`: an `Infinity` phase width and non-finite controls are not checked (repair: refuse non-finite widths and controls). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryOrderedLineage.ts:43` hands the work to `bindRecoverySavedFits`. A search of its chain (23 files and 2301 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryOrderedLineage.ts:43` hands the work to `bindRecoverySavedFits`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/bindRecoverySavedFits.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
