# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.analyzeMultiBoundarySurface

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:99` hands the work to `analyzeRecoveryMultiBoundarySurface`. No file of its chain (9 files and 400 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:99` hands the work to `analyzeRecoveryMultiBoundarySurface`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/measureRecoveryChartFace.ts:32`: `areaMm2 <= 0` lets a `NaN` area through (repair: require a finite positive area). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:99` hands the work to `analyzeRecoveryMultiBoundarySurface`. A search of its chain (9 files and 400 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:99` hands the work to `analyzeRecoveryMultiBoundarySurface`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/analyzeRecoveryMultiBoundarySurface.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.prepareImageChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:114` hands the work to `prepareRecoveryImageChart`. No file of its chain cites a work, yet it fixes numbers such as `128` at `src/internal/image-observations/prepareRecoveryImageChart.ts:40`, `64` at `src/internal/image-observations/prepareRecoveryImageChart.ts:50`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:114` hands the work to `prepareRecoveryImageChart`. Unproven. The chain (4 files and 133 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:114` hands the work to `prepareRecoveryImageChart`. A search of its chain (4 files and 133 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:114` hands the work to `prepareRecoveryImageChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-observations/prepareRecoveryImageChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.bindSavedSectionCuts

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:130` hands the work to `bindRecoverySavedSectionCuts`. No file of its chain (4 files and 229 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:130` hands the work to `bindRecoverySavedSectionCuts`. Unproven. The chain (4 files and 229 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:130` hands the work to `bindRecoverySavedSectionCuts`. A search of its chain (4 files and 229 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:130` hands the work to `bindRecoverySavedSectionCuts`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/bindRecoverySavedSectionCuts.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.collectContourFaceSupport

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:141` hands the work to `collectRecoveryContourFaceSupport`. No file of its chain (2 files and 38 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:141` hands the work to `collectRecoveryContourFaceSupport`. Unproven. The chain (2 files and 38 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:141` hands the work to `collectRecoveryContourFaceSupport`. A search of its chain (2 files and 38 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:141` hands the work to `collectRecoveryContourFaceSupport`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.extractMeshSections

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:157` hands the work to `extractRecoveryMeshSections`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/mesh-measurement/createRecoveryPlaneFrame.ts:46`, `8` at `src/internal/mesh-measurement/settleRecoveryHeights.ts:21`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33` was not traced to them across 39 files and 4047 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:157` hands the work to `extractRecoveryMeshSections`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:157` hands the work to `extractRecoveryMeshSections`. A search of its chain (39 files and 4047 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:157` hands the work to `extractRecoveryMeshSections`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/extractRecoveryMeshSections.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.observeOrderedCuts

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:186` hands the work to `observeRecoveryOrderedCuts`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/mesh-measurement/createRecoveryPlaneFrame.ts:46`, `8` at `src/internal/mesh-measurement/settleRecoveryHeights.ts:21`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:186` hands the work to `observeRecoveryOrderedCuts`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:186` hands the work to `observeRecoveryOrderedCuts`. A search of its chain (16 files and 1360 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:186` hands the work to `observeRecoveryOrderedCuts`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/observeRecoveryOrderedCuts.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.observeSection

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:198` hands the work to `observeRecoverySection`. Unproven. Some files of the chain cite works, but the origin of numbers such as `64` at `src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts:362`, `64` at `src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts:452`, `0.75` at `src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts:543`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16` was not traced to them across 16 files and 1505 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:198` hands the work to `observeRecoverySection`. Unproven. The chain (16 files and 1505 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:198` hands the work to `observeRecoverySection`. A search of its chain (16 files and 1505 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:198` hands the work to `observeRecoverySection`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/observeRecoverySection.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.observeSourceSlabs

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:214` hands the work to `observeRecoverySourceSlabs`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1074` at `src/internal/event-regions/createRecoveryEventRegionSource.ts:29` was not traced to them across 14 files and 1754 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:214` hands the work to `observeRecoverySourceSlabs`. Its chain reaches parts that accept broken input: `src/internal/section-connectivity/prepareRecoveryCriticalBrackets.ts:55-59`: a single distinct height adds `NaN` levels (repair: return no level for fewer than two heights). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:214` hands the work to `observeRecoverySourceSlabs`. A search of its chain (14 files and 1754 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:214` hands the work to `observeRecoverySourceSlabs`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/observeRecoverySourceSlabs.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.observeSourceTerminals

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:230` hands the work to `observeRecoverySourceTerminals`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:213`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:215`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:216`, `4` at `src/internal/section-connectivity/prepareRecoverySlabGraph.ts:218` was not traced to them across 12 files and 1094 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:230` hands the work to `observeRecoverySourceTerminals`. Its chain reaches parts that accept broken input: `src/internal/section-connectivity/prepareRecoveryCriticalBrackets.ts:55-59`: a single distinct height adds `NaN` levels (repair: return no level for fewer than two heights). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:230` hands the work to `observeRecoverySourceTerminals`. A search of its chain (12 files and 1094 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:230` hands the work to `observeRecoverySourceTerminals`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/observeRecoverySourceTerminals.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.prepareChartLeafBoundary

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:246` hands the work to `prepareRecoveryChartLeafBoundary`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/chart-boundaries/prepareRecoveryChartLeafBoundary.ts:69`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:246` hands the work to `prepareRecoveryChartLeafBoundary`. Unproven. The chain (4 files and 254 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:246` hands the work to `prepareRecoveryChartLeafBoundary`. A search of its chain (4 files and 254 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:246` hands the work to `prepareRecoveryChartLeafBoundary`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-boundaries/prepareRecoveryChartLeafBoundary.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.prepareCriticalBrackets

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:259` hands the work to `prepareRecoveryCriticalBrackets`. No file of its chain (1 files and 88 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:259` hands the work to `prepareRecoveryCriticalBrackets`. `src/internal/section-connectivity/prepareRecoveryCriticalBrackets.ts:55-59`: a single distinct height adds `NaN` levels (repair: return no level for fewer than two heights).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:259` hands the work to `prepareRecoveryCriticalBrackets`. A search of its chain (1 files and 88 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:259` hands the work to `prepareRecoveryCriticalBrackets`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/prepareRecoveryCriticalBrackets.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.prepareDiskBoundary

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:282` hands the work to `prepareRecoveryDiskBoundary`. No file of its chain cites a work, yet it fixes numbers such as `180` at `src/internal/chart-boundaries/prepareRecoveryDiskBoundary.ts:53`, `180` at `src/internal/chart-boundaries/prepareRecoveryDiskBoundary.ts:53`, `53` at `src/internal/chart-boundaries/prepareRecoveryDiskBoundary.ts:152`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:282` hands the work to `prepareRecoveryDiskBoundary`. Unproven. The chain (1 files and 177 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:282` hands the work to `prepareRecoveryDiskBoundary`. A search of its chain (1 files and 177 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:282` hands the work to `prepareRecoveryDiskBoundary`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-boundaries/prepareRecoveryDiskBoundary.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.prepareImageSupports

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:298` hands the work to `prepareRecoveryImageSupports`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35`, `180` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:36` was not traced to them across 12 files and 771 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:298` hands the work to `prepareRecoveryImageSupports`. Unproven. The chain (12 files and 771 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:298` hands the work to `prepareRecoveryImageSupports`. A search of its chain (12 files and 771 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:298` hands the work to `prepareRecoveryImageSupports`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-observations/prepareRecoveryImageSupports.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.keyMeshEdge

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:314` hands the work to `keyRecoveryMeshEdge`. No file of its chain (1 files and 15 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:314` hands the work to `keyRecoveryMeshEdge`. Unproven. The chain (1 files and 15 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:314` hands the work to `keyRecoveryMeshEdge`. A search of its chain (1 files and 15 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:314` hands the work to `keyRecoveryMeshEdge`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/mesh-topology/keyRecoveryMeshEdge.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.readMeshEdge

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:319` hands the work to `readRecoveryMeshEdge`. No file of its chain (1 files and 12 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:319` hands the work to `readRecoveryMeshEdge`. Unproven. The chain (1 files and 12 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:319` hands the work to `readRecoveryMeshEdge`. A search of its chain (1 files and 12 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:319` hands the work to `readRecoveryMeshEdge`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.prepareMeshIncidence

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:329` hands the work to `prepareRecoveryMeshIncidence`. No file of its chain (2 files and 97 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:329` hands the work to `prepareRecoveryMeshIncidence`. `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:329` hands the work to `prepareRecoveryMeshIncidence`. A search of its chain (2 files and 97 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:329` hands the work to `prepareRecoveryMeshIncidence`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/prepareRecoveryMeshIncidence.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryShape.ts#AutoMovieRecoveryShape.refineChartBoundaryChords

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryShape.ts:343` hands the work to `refineRecoveryChartBoundaryChords`. No file of its chain (4 files and 201 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryShape.ts:343` hands the work to `refineRecoveryChartBoundaryChords`. `src/internal/chart-boundaries/refineRecoveryChartBoundaryChords.ts:73-78`: the midpoint check refuses only `Infinity`, so `NaN` vertices pass (repair: require finite vertices).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryShape.ts:343` hands the work to `refineRecoveryChartBoundaryChords`. A search of its chain (4 files and 201 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryShape.ts:343` hands the work to `refineRecoveryChartBoundaryChords`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-boundaries/refineRecoveryChartBoundaryChords.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
