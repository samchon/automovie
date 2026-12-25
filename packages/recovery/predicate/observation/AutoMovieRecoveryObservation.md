# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observeMetaballs

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:271` hands the work to `observeMetaballs`. Unproven. Some files of the chain cite works, but the origin of numbers such as `16` at `src/internal/metaball-fitting/admitMetaballPolicy.ts:16`, `128` at `src/internal/metaball-fitting/admitMetaballPolicy.ts:17`, `2048` at `src/internal/metaball-fitting/admitMetaballPolicy.ts:18`, `1022` at `src/internal/operation-settings/RECOVERY_METRE_TOLERANCE.ts:5` was not traced to them across 39 files and 2688 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:271` hands the work to `observeMetaballs`. Its chain reaches parts that accept broken input: `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease); `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:271` hands the work to `observeMetaballs`. A search of its chain (39 files and 2688 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:271` hands the work to `observeMetaballs`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/metaball-fitting/observeMetaballs.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.metaballComponent

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:287` hands the work to `registerMetaballMesh`. No file of its chain (2 files and 32 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:287` hands the work to `registerMetaballMesh`. Unproven. The chain (2 files and 32 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:287` hands the work to `registerMetaballMesh`. A search of its chain (2 files and 32 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:287` hands the work to `registerMetaballMesh`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.extractImageFeatures

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:305` hands the work to `extractRecoveryImageFeatures`. Unproven. Some files of the chain cite works, but the origin of numbers such as `65536` at `src/internal/image-descriptors/extractRecoveryImageFeatures.ts:47`, `255` at `src/internal/image-descriptors/extractRecoveryImageFeatures.ts:47`, `19595` at `src/internal/image-descriptors/extractRecoveryImageFeatures.ts:50`, `38470` at `src/internal/image-descriptors/extractRecoveryImageFeatures.ts:50` was not traced to them across 8 files and 960 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:305` hands the work to `extractRecoveryImageFeatures`. Its chain reaches parts that accept broken input: `src/internal/image-descriptors/filterRecoveryImageGaussian.ts:28`: a sigma of 0 or `NaN` gives an all-`NaN` or empty result without a finding (repair: require a finite positive sigma). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:305` hands the work to `extractRecoveryImageFeatures`. A search of its chain (8 files and 960 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:305` hands the work to `extractRecoveryImageFeatures`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-descriptors/extractRecoveryImageFeatures.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.linkCameraTracks

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:324` hands the work to `linkRecoveryCameraTracks`. No file of its chain (2 files and 128 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:324` hands the work to `linkRecoveryCameraTracks`. Unproven. The chain (2 files and 128 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:324` hands the work to `linkRecoveryCameraTracks`. A search of its chain (2 files and 128 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:324` hands the work to `linkRecoveryCameraTracks`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-descriptors/linkRecoveryCameraTracks.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observeCameraSet

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:344` hands the work to `observeRecoveryCameraSet`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/camera-tracks/matchRecoveryImageFeatures.ts:78`, `1.6` at `src/internal/image-descriptors/RECOVERY_SCALE_SPACE_RULES.ts:17`, `0.04` at `src/internal/image-descriptors/RECOVERY_SCALE_SPACE_RULES.ts:21`, `10` at `src/internal/image-descriptors/RECOVERY_SCALE_SPACE_RULES.ts:23` was not traced to them across 16 files and 1358 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:344` hands the work to `observeRecoveryCameraSet`. Its chain reaches parts that accept broken input: `src/internal/camera-tracks/matchRecoveryImageFeatures.ts:46,99`: a `NaN` or above-one ratio accepts every reciprocal match and a `NaN` `maxPairs` disables the budget (repair: require a ratio in (0, 1] and a positive integer budget); `src/internal/image-descriptors/filterRecoveryImageGaussian.ts:28`: a sigma of 0 or `NaN` gives an all-`NaN` or empty result without a finding (repair: require a finite positive sigma). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:344` hands the work to `observeRecoveryCameraSet`. A search of its chain (16 files and 1358 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:344` hands the work to `observeRecoveryCameraSet`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-estimation/observeRecoveryCameraSet.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.estimateCameraMap

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:372` hands the work to `estimateRecoveryCameraMap`. Unproven. Some files of the chain cite works, but the origin of numbers such as `6` at `src/internal/camera-calibration/createRecoveryCameraChart.ts:77`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 123 files and 11656 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:372` hands the work to `estimateRecoveryCameraMap`. Its chain reaches parts that accept broken input: `src/internal/image-calibration/requiredRecoveryCameraTrials.ts:13-17`: an inlier count above the population returns 1 and a sample size of 0 returns 1, where the documented impossible case is `Infinity` (repair: refuse impossible counts); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers); `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:372` hands the work to `estimateRecoveryCameraMap`. A search of its chain (123 files and 11656 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:372` hands the work to `estimateRecoveryCameraMap`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-estimation/estimateRecoveryCameraMap.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.estimateCameraPair

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:387` hands the work to `estimateRecoveryCameraPair`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/camera-tracks/matchRecoveryImageFeatures.ts:78`, `1.6` at `src/internal/image-descriptors/RECOVERY_SCALE_SPACE_RULES.ts:17`, `0.04` at `src/internal/image-descriptors/RECOVERY_SCALE_SPACE_RULES.ts:21`, `10` at `src/internal/image-descriptors/RECOVERY_SCALE_SPACE_RULES.ts:23` was not traced to them across 77 files and 6185 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:387` hands the work to `estimateRecoveryCameraPair`. Its chain reaches parts that accept broken input: `src/internal/camera-tracks/matchRecoveryImageFeatures.ts:46,99`: a `NaN` or above-one ratio accepts every reciprocal match and a `NaN` `maxPairs` disables the budget (repair: require a ratio in (0, 1] and a positive integer budget); `src/internal/image-descriptors/filterRecoveryImageGaussian.ts:28`: a sigma of 0 or `NaN` gives an all-`NaN` or empty result without a finding (repair: require a finite positive sigma); `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation); `src/internal/image-calibration/measureRecoveryHomographyErrors.ts:30-39`: a `NaN` pixel returns `NaN` instead of `null` (repair: return `null` for any non-finite term). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:387` hands the work to `estimateRecoveryCameraPair`. A search of its chain (77 files and 6185 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:387` hands the work to `estimateRecoveryCameraPair`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-estimation/estimateRecoveryCameraPair.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.estimateCameraScene

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:404` hands the work to `estimateRecoveryCameraScene`. Unproven. Some files of the chain cite works, but the origin of numbers such as `6` at `src/internal/camera-calibration/createRecoveryCameraChart.ts:77`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 121 files and 11621 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:404` hands the work to `estimateRecoveryCameraScene`. Its chain reaches parts that accept broken input: `src/internal/image-calibration/requiredRecoveryCameraTrials.ts:13-17`: an inlier count above the population returns 1 and a sample size of 0 returns 1, where the documented impossible case is `Infinity` (repair: refuse impossible counts); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers); `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:404` hands the work to `estimateRecoveryCameraScene`. A search of its chain (121 files and 11621 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:404` hands the work to `estimateRecoveryCameraScene`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-estimation/estimateRecoveryCameraScene.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observeMesh

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:419` hands the work to `observeRecovery`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:112`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:114`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:147`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4` was not traced to them across 53 files and 4890 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:419` hands the work to `observeRecovery`. Its chain reaches parts that accept broken input: `src/internal/curve-conversion/convertRecoveryCurve.ts:36`: an `Infinity` phase width and non-finite controls are not checked (repair: refuse non-finite widths and controls); `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:419` hands the work to `observeRecovery`. A search of its chain (53 files and 4890 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:419` hands the work to `observeRecovery`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/mesh-observations/observeRecovery.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observeAtlas

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:467` hands the work to `observeRecoveryAtlas`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35`, `180` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:36` was not traced to them across 90 files and 14402 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:467` hands the work to `observeRecoveryAtlas`. Its chain reaches parts that accept broken input: `src/internal/chart-boundaries/refineRecoveryChartBoundaryChords.ts:73-78`: the midpoint check refuses only `Infinity`, so `NaN` vertices pass (repair: require finite vertices); `src/internal/chart-topology/measureRecoveryChartFace.ts:32`: `areaMm2 <= 0` lets a `NaN` area through (repair: require a finite positive area); `src/internal/profile-fitting/settleRecoveryScalarIntervals.ts:31,52`: `NaN` levels are accepted and a `NaN` window is reported as having no width (repair: refuse non-finite levels); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:467` hands the work to `observeRecoveryAtlas`. A search of its chain (90 files and 14402 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:467` hands the work to `observeRecoveryAtlas`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-observations/observeRecoveryAtlas.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observeImages

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:486` hands the work to `observeRecoveryImages`. Unproven. Some files of the chain cite works, but the origin of numbers such as `255` at `src/internal/image-observations/observeRecoveryImages.ts:25`, `16` at `src/internal/image-observations/observeRecoveryImages.ts:25`, `255` at `src/internal/image-observations/observeRecoveryImages.ts:115`, `255` at `src/internal/image-observations/observeRecoveryImages.ts:117` was not traced to them across 14 files and 1031 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:486` hands the work to `observeRecoveryImages`. Unproven. The chain (14 files and 1031 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:486` hands the work to `observeRecoveryImages`. A search of its chain (14 files and 1031 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:486` hands the work to `observeRecoveryImages`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-observations/observeRecoveryImages.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observePolyline

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:500` hands the work to `observeRecoveryPolyline`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:112`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:114`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:147`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4` was not traced to them across 20 files and 1752 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:500` hands the work to `observeRecoveryPolyline`. Its chain reaches parts that accept broken input: `src/internal/curve-conversion/convertRecoveryCurve.ts:36`: an `Infinity` phase width and non-finite controls are not checked (repair: refuse non-finite widths and controls). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:500` hands the work to `observeRecoveryPolyline`. A search of its chain (20 files and 1752 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:500` hands the work to `observeRecoveryPolyline`. `prepareRecoveryPlanarSection.test.ts` calls it for successful results only and asserts no refusal of this member. Only its internal part has a test (`src/internal/polyline-fitting/observeRecoveryPolyline.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observeSections

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:522` hands the work to `observeRecoverySections`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:112`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:114`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:147`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4` was not traced to them across 52 files and 5766 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:522` hands the work to `observeRecoverySections`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range); `src/internal/curve-conversion/convertRecoveryCurve.ts:36`: an `Infinity` phase width and non-finite controls are not checked (repair: refuse non-finite widths and controls); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds); `src/internal/section-connectivity/prepareRecoveryCriticalBrackets.ts:55-59`: a single distinct height adds `NaN` levels (repair: return no level for fewer than two heights). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:522` hands the work to `observeRecoverySections`. A search of its chain (52 files and 5766 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:522` hands the work to `observeRecoverySections`. `prepareRecoveryPlanarSection.test.ts` calls it for successful results only and asserts no refusal of this member. Only its internal part has a test (`src/internal/mesh-observations/observeRecoverySections.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observeSlabs

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:549` hands the work to `observeRecoverySlabs`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/mesh-measurement/createRecoveryPlaneFrame.ts:46`, `1074` at `src/internal/event-regions/createRecoveryEventRegionSource.ts:29`, `8` at `src/internal/mesh-measurement/settleRecoveryHeights.ts:21` was not traced to them across 34 files and 3410 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:549` hands the work to `observeRecoverySlabs`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds); `src/internal/section-connectivity/prepareRecoveryCriticalBrackets.ts:55-59`: a single distinct height adds `NaN` levels (repair: return no level for fewer than two heights). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:549` hands the work to `observeRecoverySlabs`. A search of its chain (34 files and 3410 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:549` hands the work to `observeRecoverySlabs`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/mesh-observations/observeRecoverySlabs.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.prepareInput

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:565` hands the work to `prepareRecoveryMeshInput`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1000` at `src/internal/units/MILLIMETRES_PER_METRE.ts:5`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 10 files and 427 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:565` hands the work to `prepareRecoveryMeshInput`. Unproven. The chain (10 files and 427 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:565` hands the work to `prepareRecoveryMeshInput`. A search of its chain (10 files and 427 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:565` hands the work to `prepareRecoveryMeshInput`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/mesh-observations/prepareRecoveryMeshInput.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.resumeContours

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:579` hands the work to `resumeRecoveryContours`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:112`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:114`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:147`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4` was not traced to them across 41 files and 3871 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:579` hands the work to `resumeRecoveryContours`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range); `src/internal/curve-conversion/convertRecoveryCurve.ts:36`: an `Infinity` phase width and non-finite controls are not checked (repair: refuse non-finite widths and controls); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:579` hands the work to `resumeRecoveryContours`. A search of its chain (41 files and 3871 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:579` hands the work to `resumeRecoveryContours`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/mesh-observations/resumeRecoveryContours.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.transportChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:599` hands the work to `transportRecoveryChart`. No file of its chain (2 files and 421 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:599` hands the work to `transportRecoveryChart`. Unproven. The chain (2 files and 421 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:599` hands the work to `transportRecoveryChart`. A search of its chain (2 files and 421 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:599` hands the work to `transportRecoveryChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/transportRecoveryChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.prepareAtlasObservationSource

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:613` hands the work to `prepareRecoveryAtlasObservationSource`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1074` at `src/internal/event-regions/createRecoveryEventRegionSource.ts:29`, `1022` at `src/internal/operation-settings/RECOVERY_METRE_TOLERANCE.ts:5`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33` was not traced to them across 18 files and 1579 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:613` hands the work to `prepareRecoveryAtlasObservationSource`. Its chain reaches parts that accept broken input: `src/internal/profile-fitting/settleRecoveryScalarIntervals.ts:31,52`: `NaN` levels are accepted and a `NaN` window is reported as having no width (repair: refuse non-finite levels); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:613` hands the work to `prepareRecoveryAtlasObservationSource`. A search of its chain (18 files and 1579 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:613` hands the work to `prepareRecoveryAtlasObservationSource`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-observations/prepareRecoveryAtlasObservationSource.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observeAtlasCreases

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:625` hands the work to `observeRecoveryAtlasCreases`. No file of its chain cites a work, yet it fixes numbers such as `180` at `src/internal/mesh-measurement/measureRecoveryTurnDegrees.ts:19`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:625` hands the work to `observeRecoveryAtlasCreases`. Unproven. The chain (2 files and 110 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:625` hands the work to `observeRecoveryAtlasCreases`. A search of its chain (2 files and 110 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:625` hands the work to `observeRecoveryAtlasCreases`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-observations/observeRecoveryAtlasCreases.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observeAtlasFeatures

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:637` hands the work to `observeRecoveryAtlasFeatures`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35`, `180` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:36` was not traced to them across 26 files and 3086 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:637` hands the work to `observeRecoveryAtlasFeatures`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/measureRecoveryChartFace.ts:32`: `areaMm2 <= 0` lets a `NaN` area through (repair: require a finite positive area). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:637` hands the work to `observeRecoveryAtlasFeatures`. A search of its chain (26 files and 3086 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:637` hands the work to `observeRecoveryAtlasFeatures`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-observations/observeRecoveryAtlasFeatures.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.observeAtlasChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:650` hands the work to `observeRecoveryAtlasChart`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-topology/prepareRecoveryDiskChart.ts:179`, `4` at `src/internal/chart-topology/prepareRecoveryDiskChart.ts:199`, `4` at `src/internal/chart-topology/prepareRecoveryDiskChart.ts:351`, `180` at `src/internal/chart-boundaries/prepareRecoveryDiskBoundary.ts:53` was not traced to them across 22 files and 2046 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:650` hands the work to `observeRecoveryAtlasChart`. Its chain reaches parts that accept broken input: `src/internal/chart-boundaries/refineRecoveryChartBoundaryChords.ts:73-78`: the midpoint check refuses only `Infinity`, so `NaN` vertices pass (repair: require finite vertices); `src/internal/chart-topology/measureRecoveryChartFace.ts:32`: `areaMm2 <= 0` lets a `NaN` area through (repair: require a finite positive area). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:650` hands the work to `observeRecoveryAtlasChart`. A search of its chain (22 files and 2046 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:650` hands the work to `observeRecoveryAtlasChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-observations/observeRecoveryAtlasChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.publishAtlasObservation

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:663` hands the work to `publishRecoveryAtlasObservation`. Unproven. Some files of the chain cite works, but the origin of numbers such as `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4`, `4` at `src/internal/chart-fitting/assembleRecoveryChart.ts:88`, `4` at `src/internal/chart-fitting/assembleRecoveryChart.ts:214`, `4` at `src/internal/chart-fitting/assembleRecoveryChartLeaf.ts:49` was not traced to them across 53 files and 9497 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:663` hands the work to `publishRecoveryAtlasObservation`. Its chain reaches parts that accept broken input: `src/internal/chart-boundaries/augmentRecoveryChartBoundaryNetwork.ts:101,289`: `NaN` areas pass `area <= 0 || area === Infinity` (repair: require finite positive areas); `src/internal/chart-boundaries/createRecoveryChartBoundaryNetworkRegistry.ts:80-97`: a `NaN` insertion fraction passes the open-interval guard (repair: require a finite fraction inside (0, 1)); `src/internal/chart-boundaries/refineRecoveryChartBoundaryChords.ts:73-78`: the midpoint check refuses only `Infinity`, so `NaN` vertices pass (repair: require finite vertices); `src/internal/chart-fitting/createRecoveryChartPhysicalJet.ts:29-174`: every guard is a comparison that `NaN` passes, so `NaN` points or length return success with `NaN` directions (repair: require finite points, parameters, bounds and length). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:663` hands the work to `publishRecoveryAtlasObservation`. A search of its chain (53 files and 9497 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:663` hands the work to `publishRecoveryAtlasObservation`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/atlas-observations/publishRecoveryAtlasObservation.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.reconcileChartBoundaryNetwork

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:675` hands the work to `reconcileRecoveryChartBoundaryNetwork`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/chart-boundaries/bindRecoveryChartBoundaryNetwork.ts:213`, `4` at `src/internal/chart-boundaries/createRecoveryChartBoundaryNetworkRegistry.ts:135`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:675` hands the work to `reconcileRecoveryChartBoundaryNetwork`. Its chain reaches parts that accept broken input: `src/internal/chart-boundaries/augmentRecoveryChartBoundaryNetwork.ts:101,289`: `NaN` areas pass `area <= 0 || area === Infinity` (repair: require finite positive areas); `src/internal/chart-boundaries/createRecoveryChartBoundaryNetworkRegistry.ts:80-97`: a `NaN` insertion fraction passes the open-interval guard (repair: require a finite fraction inside (0, 1)). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:675` hands the work to `reconcileRecoveryChartBoundaryNetwork`. A search of its chain (9 files and 1185 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:675` hands the work to `reconcileRecoveryChartBoundaryNetwork`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-boundaries/reconcileRecoveryChartBoundaryNetwork.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.prepareAnnularChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:693` hands the work to `prepareRecoveryAnnularChart`. No file of its chain (5 files and 401 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:693` hands the work to `prepareRecoveryAnnularChart`. Unproven. The chain (5 files and 401 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:693` hands the work to `prepareRecoveryAnnularChart`. A search of its chain (5 files and 401 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:693` hands the work to `prepareRecoveryAnnularChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/prepareRecoveryAnnularChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.prepareDiskChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:713` hands the work to `prepareRecoveryDiskChart`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-topology/prepareRecoveryDiskChart.ts:179`, `4` at `src/internal/chart-topology/prepareRecoveryDiskChart.ts:199`, `4` at `src/internal/chart-topology/prepareRecoveryDiskChart.ts:351`, `180` at `src/internal/chart-boundaries/prepareRecoveryDiskBoundary.ts:53` was not traced to them across 15 files and 1205 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:713` hands the work to `prepareRecoveryDiskChart`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/measureRecoveryChartFace.ts:32`: `areaMm2 <= 0` lets a `NaN` area through (repair: require a finite positive area). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:713` hands the work to `prepareRecoveryDiskChart`. A search of its chain (15 files and 1205 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:713` hands the work to `prepareRecoveryDiskChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/prepareRecoveryDiskChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.analyzeMultiBoundaryChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:725` hands the work to `analyzeRecoveryMultiBoundaryChart`. Unproven. The chain (13 files and 957 lines) cites a work, but whether the public declaration names the units, scale sources and limit results was not established. Repair: state them on the public member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:725` hands the work to `analyzeRecoveryMultiBoundaryChart`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/measureRecoveryChartFace.ts:32`: `areaMm2 <= 0` lets a `NaN` area through (repair: require a finite positive area). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:725` hands the work to `analyzeRecoveryMultiBoundaryChart`. A search of its chain (13 files and 957 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:725` hands the work to `analyzeRecoveryMultiBoundaryChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/analyzeRecoveryMultiBoundaryChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.prepareChartCollar

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:738` hands the work to `prepareRecoveryChartCollar`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-fitting/prepareRecoveryChartCollar.ts:38`, `4` at `src/internal/chart-fitting/prepareRecoveryChartCollar.ts:40`, `5` at `src/internal/chart-fitting/prepareRecoveryChartCollar.ts:61`, `4` at `src/internal/chart-fitting/prepareRecoveryChartCollar.ts:61` was not traced to them across 8 files and 584 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:738` hands the work to `prepareRecoveryChartCollar`. Unproven. The chain (8 files and 584 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:738` hands the work to `prepareRecoveryChartCollar`. A search of its chain (8 files and 584 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:738` hands the work to `prepareRecoveryChartCollar`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/prepareRecoveryChartCollar.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.collectChartAreaObservations

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:752` hands the work to `collectRecoveryChartAreaObservations`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-fitting/collectRecoveryChartAreaObservations.ts:66`, `0.025446043828620757` at `src/internal/chart-fitting/collectRecoveryChartAreaObservations.ts:115`, `0.12923440720030277` at `src/internal/chart-fitting/collectRecoveryChartAreaObservations.ts:115`, `0.2970774243113014` at `src/internal/chart-fitting/collectRecoveryChartAreaObservations.ts:115` was not traced to them across 9 files and 943 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:752` hands the work to `collectRecoveryChartAreaObservations`. Its chain reaches parts that accept broken input: `src/internal/chart-fitting/createRecoveryChartPhysicalJet.ts:29-174`: every guard is a comparison that `NaN` passes, so `NaN` points or length return success with `NaN` directions (repair: require finite points, parameters, bounds and length). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:752` hands the work to `collectRecoveryChartAreaObservations`. A search of its chain (9 files and 943 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:752` hands the work to `collectRecoveryChartAreaObservations`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/collectRecoveryChartAreaObservations.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.assembleChartBatch

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:769` hands the work to `assembleRecoveryChartBatch`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-boundaries/bindRecoveryChartBoundaryNetwork.ts:213`, `4` at `src/internal/chart-boundaries/createRecoveryChartBoundaryNetworkRegistry.ts:135`, `4` at `src/internal/chart-fitting/fitRecoveryChartSurface.ts:61`, `4` at `src/internal/chart-fitting/fitRecoveryChartSurface.ts:71` was not traced to them across 48 files and 8407 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:769` hands the work to `assembleRecoveryChartBatch`. Its chain reaches parts that accept broken input: `src/internal/chart-boundaries/augmentRecoveryChartBoundaryNetwork.ts:101,289`: `NaN` areas pass `area <= 0 || area === Infinity` (repair: require finite positive areas); `src/internal/chart-boundaries/createRecoveryChartBoundaryNetworkRegistry.ts:80-97`: a `NaN` insertion fraction passes the open-interval guard (repair: require a finite fraction inside (0, 1)); `src/internal/chart-boundaries/refineRecoveryChartBoundaryChords.ts:73-78`: the midpoint check refuses only `Infinity`, so `NaN` vertices pass (repair: require finite vertices); `src/internal/chart-fitting/createRecoveryChartPhysicalJet.ts:29-174`: every guard is a comparison that `NaN` passes, so `NaN` points or length return success with `NaN` directions (repair: require finite points, parameters, bounds and length). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:769` hands the work to `assembleRecoveryChartBatch`. A search of its chain (48 files and 8407 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:769` hands the work to `assembleRecoveryChartBatch`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/assembleRecoveryChartBatch.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.streamChartFitRows

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:781` hands the work to `streamRecoveryChartFitRows`. No file of its chain cites a work, yet it fixes numbers such as `16` at `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:48`, `4` at `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:50`, `4` at `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:52`, `16` at `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:106`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:781` hands the work to `streamRecoveryChartFitRows`. `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:63-141`: a `NaN` target or directional weight yields a successful `NaN` row (repair: require finite targets and weights).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:781` hands the work to `streamRecoveryChartFitRows`. A search of its chain (4 files and 205 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:781` hands the work to `streamRecoveryChartFitRows`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/streamRecoveryChartFitRows.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.assembleRecoveryChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:794` hands the work to `assembleRecoveryChart`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/chart-fitting/assembleRecoveryChart.ts:88`, `4` at `src/internal/chart-fitting/assembleRecoveryChart.ts:214`, `4` at `src/internal/chart-fitting/assembleRecoveryChartLeaf.ts:49`, `4` at `src/internal/chart-fitting/assembleRecoveryChartLeaf.ts:79`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:794` hands the work to `assembleRecoveryChart`. Unproven. The chain (5 files and 779 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:794` hands the work to `assembleRecoveryChart`. A search of its chain (5 files and 779 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:794` hands the work to `assembleRecoveryChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/assembleRecoveryChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createChartBoundary

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:807` hands the work to `createRecoveryChartBoundary`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35`, `180` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:36` was not traced to them across 14 files and 1426 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:807` hands the work to `createRecoveryChartBoundary`. Unproven. The chain (14 files and 1426 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:807` hands the work to `createRecoveryChartBoundary`. A search of its chain (14 files and 1426 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:807` hands the work to `createRecoveryChartBoundary`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-boundaries/createRecoveryChartBoundary.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.augmentChartBoundaryNetwork

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:819` hands the work to `augmentRecoveryChartBoundaryNetwork`. No file of its chain (5 files and 380 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:819` hands the work to `augmentRecoveryChartBoundaryNetwork`. `src/internal/chart-boundaries/augmentRecoveryChartBoundaryNetwork.ts:101,289`: `NaN` areas pass `area <= 0 || area === Infinity` (repair: require finite positive areas).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:819` hands the work to `augmentRecoveryChartBoundaryNetwork`. A search of its chain (5 files and 380 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:819` hands the work to `augmentRecoveryChartBoundaryNetwork`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-boundaries/augmentRecoveryChartBoundaryNetwork.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.bindChartBoundaryNetwork

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:832` hands the work to `bindRecoveryChartBoundaryNetwork`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/chart-boundaries/bindRecoveryChartBoundaryNetwork.ts:213`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:832` hands the work to `bindRecoveryChartBoundaryNetwork`. Unproven. The chain (4 files and 478 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:832` hands the work to `bindRecoveryChartBoundaryNetwork`. A search of its chain (4 files and 478 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:832` hands the work to `bindRecoveryChartBoundaryNetwork`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-boundaries/bindRecoveryChartBoundaryNetwork.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createChartBoundaryNetworkRegistry

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:849` hands the work to `createRecoveryChartBoundaryNetworkRegistry`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/chart-boundaries/createRecoveryChartBoundaryNetworkRegistry.ts:135`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:849` hands the work to `createRecoveryChartBoundaryNetworkRegistry`. `src/internal/chart-boundaries/createRecoveryChartBoundaryNetworkRegistry.ts:80-97`: a `NaN` insertion fraction passes the open-interval guard (repair: require a finite fraction inside (0, 1)).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:849` hands the work to `createRecoveryChartBoundaryNetworkRegistry`. A search of its chain (3 files and 375 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:849` hands the work to `createRecoveryChartBoundaryNetworkRegistry`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-boundaries/createRecoveryChartBoundaryNetworkRegistry.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.solveChartBox

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:863` hands the work to `solveRecoveryChartBox`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-constraints/solveRecoveryChartBox.ts:467`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 7 files and 791 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:863` hands the work to `solveRecoveryChartBox`. Unproven. The chain (7 files and 791 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:863` hands the work to `solveRecoveryChartBox`. A search of its chain (7 files and 791 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:863` hands the work to `solveRecoveryChartBox`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-constraints/solveRecoveryChartBox.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.relateChartControls

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:876` hands the work to `relateRecoveryChartControls`. No file of its chain (3 files and 247 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:876` hands the work to `relateRecoveryChartControls`. `src/internal/chart-constraints/relateRecoveryChartControls.ts:106-155`: `NaN` weights and fixed points pass the `Infinity` checks and return success with `NaN` expressions (repair: require finite weights, points and count).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:876` hands the work to `relateRecoveryChartControls`. A search of its chain (3 files and 247 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:876` hands the work to `relateRecoveryChartControls`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-constraints/relateRecoveryChartControls.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.prepareChartFit

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:888` hands the work to `prepareRecoveryChartFit`. No file of its chain cites a work, yet it fixes numbers such as `16` at `src/internal/chart-fitting/prepareRecoveryChartFit.ts:63`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:888` hands the work to `prepareRecoveryChartFit`. Its chain reaches parts that accept broken input: `src/internal/chart-constraints/relateRecoveryChartControls.ts:106-155`: `NaN` weights and fixed points pass the `Infinity` checks and return success with `NaN` expressions (repair: require finite weights, points and count). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:888` hands the work to `prepareRecoveryChartFit`. A search of its chain (5 files and 426 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:888` hands the work to `prepareRecoveryChartFit`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/prepareRecoveryChartFit.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createChartFitReport

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:901` hands the work to `createRecoveryChartFitReport`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-fitting/createRecoveryChartFitReport.ts:107`, `4` at `src/internal/chart-fitting/createRecoveryChartFitReport.ts:109`, `4` at `src/internal/chart-fitting/createRecoveryChartFitReport.ts:110`, `16` at `src/internal/chart-fitting/createRecoveryChartFitReport.ts:165` was not traced to them across 9 files and 944 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:901` hands the work to `createRecoveryChartFitReport`. Its chain reaches parts that accept broken input: `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:63-141`: a `NaN` target or directional weight yields a successful `NaN` row (repair: require finite targets and weights). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:901` hands the work to `createRecoveryChartFitReport`. A search of its chain (9 files and 944 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:901` hands the work to `createRecoveryChartFitReport`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/createRecoveryChartFitReport.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createFeatureChartCuts

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:917` hands the work to `createRecoveryFeatureChartCuts`. No file of its chain cites a work, yet it fixes numbers such as `180` at `src/internal/chart-topology/createRecoveryFeatureChartCuts.ts:89`, `8` at `src/internal/chart-topology/subdivideRecoveryFeatureChartCuts.ts:43`, `1074` at `src/internal/chart-topology/subdivideRecoveryFeatureChartCuts.ts:50`, `53` at `src/internal/chart-topology/subdivideRecoveryFeatureChartCuts.ts:58`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:917` hands the work to `createRecoveryFeatureChartCuts`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/measureRecoveryChartFace.ts:32`: `areaMm2 <= 0` lets a `NaN` area through (repair: require a finite positive area). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:917` hands the work to `createRecoveryFeatureChartCuts`. A search of its chain (13 files and 1419 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:917` hands the work to `createRecoveryFeatureChartCuts`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/createRecoveryFeatureChartCuts.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.solveChartFit

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:929` hands the work to `solveRecoveryChartFit`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-constraints/solveRecoveryChartBox.ts:467`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 9 files and 1038 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:929` hands the work to `solveRecoveryChartFit`. Unproven. The chain (9 files and 1038 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:929` hands the work to `solveRecoveryChartFit`. A search of its chain (9 files and 1038 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:929` hands the work to `solveRecoveryChartFit`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/solveRecoveryChartFit.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createChartFitSystem

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:944` hands the work to `createRecoveryChartFitSystem`. Unproven. Some files of the chain cite works, but the origin of numbers such as `16` at `src/internal/chart-fitting/createRecoveryChartFitSystem.ts:172`, `1.01` at `src/internal/sparse-rank/createRecoveryColumnRank.ts:355`, `5` at `src/internal/sparse-rank/createRecoveryColumnRank.ts:375`, `16` at `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:48` was not traced to them across 7 files and 1044 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:944` hands the work to `createRecoveryChartFitSystem`. Its chain reaches parts that accept broken input: `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:63-141`: a `NaN` target or directional weight yields a successful `NaN` row (repair: require finite targets and weights). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:944` hands the work to `createRecoveryChartFitSystem`. A search of its chain (7 files and 1044 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:944` hands the work to `createRecoveryChartFitSystem`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/createRecoveryChartFitSystem.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.assembleChartLeaf

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:957` hands the work to `assembleRecoveryChartLeaf`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/chart-fitting/assembleRecoveryChartLeaf.ts:49`, `4` at `src/internal/chart-fitting/assembleRecoveryChartLeaf.ts:79`, `4` at `src/internal/chart-fitting/assembleRecoveryChartLeaf.ts:278`, `4` at `src/internal/chart-fitting/assembleRecoveryChartLeaf.ts:281`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:957` hands the work to `assembleRecoveryChartLeaf`. Unproven. The chain (4 files and 467 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:957` hands the work to `assembleRecoveryChartLeaf`. A search of its chain (4 files and 467 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:957` hands the work to `assembleRecoveryChartLeaf`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/assembleRecoveryChartLeaf.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createChartLeafControls

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:970` hands the work to `createRecoveryChartLeafControls`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-fitting/createRecoveryChartLeafControls.ts:48`, `4` at `src/internal/chart-fitting/createRecoveryChartLeafControls.ts:184`, `4` at `src/internal/chart-fitting/createRecoveryChartLeafControls.ts:199`, `4` at `src/internal/chart-fitting/createRecoveryChartLeafControls.ts:238` was not traced to them across 8 files and 947 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:970` hands the work to `createRecoveryChartLeafControls`. Unproven. The chain (8 files and 947 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:970` hands the work to `createRecoveryChartLeafControls`. A search of its chain (8 files and 947 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:970` hands the work to `createRecoveryChartLeafControls`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/createRecoveryChartLeafControls.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.fitChartLeaf

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:984` hands the work to `fitRecoveryChartLeaf`. Unproven. Some files of the chain cite works, but the origin of numbers such as `16` at `src/internal/chart-fitting/fitRecoveryChartLeaf.ts:208`, `4` at `src/internal/chart-fitting/fitRecoveryChartLeaf.ts:257`, `4` at `src/internal/chart-fitting/fitRecoveryChartLeaf.ts:261`, `4` at `src/internal/chart-fitting/fitRecoveryChartLeaf.ts:275` was not traced to them across 31 files and 5637 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:984` hands the work to `fitRecoveryChartLeaf`. Its chain reaches parts that accept broken input: `src/internal/chart-fitting/createRecoveryChartPhysicalJet.ts:29-174`: every guard is a comparison that `NaN` passes, so `NaN` points or length return success with `NaN` directions (repair: require finite points, parameters, bounds and length); `src/internal/chart-fitting/streamRecoveryChartFitRows.ts:63-141`: a `NaN` target or directional weight yields a successful `NaN` row (repair: require finite targets and weights); `src/internal/chart-constraints/relateRecoveryChartControls.ts:106-155`: `NaN` weights and fixed points pass the `Infinity` checks and return success with `NaN` expressions (repair: require finite weights, points and count). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:984` hands the work to `fitRecoveryChartLeaf`. A search of its chain (31 files and 5637 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:984` hands the work to `fitRecoveryChartLeaf`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/fitRecoveryChartLeaf.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createChartPhysicalJet

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:997` hands the work to `createRecoveryChartPhysicalJet`. No file of its chain (3 files and 236 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:997` hands the work to `createRecoveryChartPhysicalJet`. `src/internal/chart-fitting/createRecoveryChartPhysicalJet.ts:29-174`: every guard is a comparison that `NaN` passes, so `NaN` points or length return success with `NaN` directions (repair: require finite points, parameters, bounds and length).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:997` hands the work to `createRecoveryChartPhysicalJet`. A search of its chain (3 files and 236 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:997` hands the work to `createRecoveryChartPhysicalJet`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/createRecoveryChartPhysicalJet.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.closeChartRefinement

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1010` hands the work to `closeRecoveryChartRefinement`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/chart-fitting/closeRecoveryChartRefinement.ts:122`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 8 files and 718 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1010` hands the work to `closeRecoveryChartRefinement`. Unproven. The chain (8 files and 718 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1010` hands the work to `closeRecoveryChartRefinement`. A search of its chain (8 files and 718 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1010` hands the work to `closeRecoveryChartRefinement`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-fitting/closeRecoveryChartRefinement.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createEventRegion

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1023` hands the work to `createRecoveryEventRegion`. No file of its chain cites a work, yet it fixes numbers such as `1074` at `src/internal/event-regions/createRecoveryEventRegionSource.ts:29`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1023` hands the work to `createRecoveryEventRegion`. Unproven. The chain (8 files and 1001 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1023` hands the work to `createRecoveryEventRegion`. A search of its chain (8 files and 1001 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1023` hands the work to `createRecoveryEventRegion`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-regions/createRecoveryEventRegion.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createEventRegionCells

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1037` hands the work to `createRecoveryEventRegionCells`. No file of its chain (1 files and 195 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1037` hands the work to `createRecoveryEventRegionCells`. Unproven. The chain (1 files and 195 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1037` hands the work to `createRecoveryEventRegionCells`. A search of its chain (1 files and 195 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1037` hands the work to `createRecoveryEventRegionCells`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-regions/createRecoveryEventRegionCells.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createEventRegionPorts

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1051` hands the work to `createRecoveryEventRegionPorts`. No file of its chain (1 files and 178 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1051` hands the work to `createRecoveryEventRegionPorts`. Unproven. The chain (1 files and 178 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1051` hands the work to `createRecoveryEventRegionPorts`. A search of its chain (1 files and 178 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1051` hands the work to `createRecoveryEventRegionPorts`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-regions/createRecoveryEventRegionPorts.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createEventRegionSource

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1073` hands the work to `createRecoveryEventRegionSource`. No file of its chain cites a work, yet it fixes numbers such as `1074` at `src/internal/event-regions/createRecoveryEventRegionSource.ts:29`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1073` hands the work to `createRecoveryEventRegionSource`. Unproven. The chain (2 files and 133 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1073` hands the work to `createRecoveryEventRegionSource`. A search of its chain (2 files and 133 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1073` hands the work to `createRecoveryEventRegionSource`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-regions/createRecoveryEventRegionSource.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createEventRegionTopology

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1085` hands the work to `createRecoveryEventRegionTopology`. No file of its chain (4 files and 454 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1085` hands the work to `createRecoveryEventRegionTopology`. Unproven. The chain (4 files and 454 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1085` hands the work to `createRecoveryEventRegionTopology`. A search of its chain (4 files and 454 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1085` hands the work to `createRecoveryEventRegionTopology`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-regions/createRecoveryEventRegionTopology.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.computeAtlasObservationNormals

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1098` hands the work to `computeRecoveryAtlasObservationNormals`. No file of its chain (1 files and 28 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1098` hands the work to `computeRecoveryAtlasObservationNormals`. Unproven. The chain (1 files and 28 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1098` hands the work to `computeRecoveryAtlasObservationNormals`. A search of its chain (1 files and 28 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1098` hands the work to `computeRecoveryAtlasObservationNormals`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.extractFeatureChartSeams

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1111` hands the work to `extractRecoveryFeatureChartSeams`. No file of its chain (2 files and 272 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1111` hands the work to `extractRecoveryFeatureChartSeams`. It works on integer topology and refuses a broken incidence, bank or ownership through `fail`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1111` hands the work to `extractRecoveryFeatureChartSeams`. A search of its chain (2 files and 272 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1111` hands the work to `extractRecoveryFeatureChartSeams`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/extractRecoveryFeatureChartSeams.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.subdivideFeatureChartCuts

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1126` hands the work to `subdivideRecoveryFeatureChartCuts`. No file of its chain cites a work, yet it fixes numbers such as `8` at `src/internal/chart-topology/subdivideRecoveryFeatureChartCuts.ts:43`, `1074` at `src/internal/chart-topology/subdivideRecoveryFeatureChartCuts.ts:50`, `53` at `src/internal/chart-topology/subdivideRecoveryFeatureChartCuts.ts:58`, `1075` at `src/internal/chart-topology/subdivideRecoveryFeatureChartCuts.ts:69`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1126` hands the work to `subdivideRecoveryFeatureChartCuts`. Unproven. The chain (2 files and 314 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1126` hands the work to `subdivideRecoveryFeatureChartCuts`. A search of its chain (2 files and 314 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1126` hands the work to `subdivideRecoveryFeatureChartCuts`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/subdivideRecoveryFeatureChartCuts.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.inspectFeatureChartTopology

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1158` hands the work to `inspectRecoveryFeatureChartTopology`. No file of its chain (8 files and 359 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1158` hands the work to `inspectRecoveryFeatureChartTopology`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/measureRecoveryChartFace.ts:32`: `areaMm2 <= 0` lets a `NaN` area through (repair: require a finite positive area). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1158` hands the work to `inspectRecoveryFeatureChartTopology`. A search of its chain (8 files and 359 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1158` hands the work to `inspectRecoveryFeatureChartTopology`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/inspectRecoveryFeatureChartTopology.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.prepareFeatureChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1173` hands the work to `prepareRecoveryFeatureChart`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35`, `180` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:36` was not traced to them across 25 files and 2939 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1173` hands the work to `prepareRecoveryFeatureChart`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/measureRecoveryChartFace.ts:32`: `areaMm2 <= 0` lets a `NaN` area through (repair: require a finite positive area). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1173` hands the work to `prepareRecoveryFeatureChart`. A search of its chain (25 files and 2939 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1173` hands the work to `prepareRecoveryFeatureChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-topology/prepareRecoveryFeatureChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.createObservationPolicy

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1185` hands the work to `createRecoveryObservationPolicy`. No file of its chain (1 files and 20 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1185` hands the work to `createRecoveryObservationPolicy`. Unproven. The chain (1 files and 20 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1185` hands the work to `createRecoveryObservationPolicy`. A search of its chain (1 files and 20 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1185` hands the work to `createRecoveryObservationPolicy`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.encodeDiagnosticNumber

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1196` hands the work to `encodeRecoveryDiagnosticNumber`. It is a textual encoding with no numeric method, constant or scale.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1196` hands the work to `encodeRecoveryDiagnosticNumber`. It names a non-finite value instead of letting a serializer turn it into `null`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1196` hands the work to `encodeRecoveryDiagnosticNumber`. A search of its chain (1 files and 15 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1196` hands the work to `encodeRecoveryDiagnosticNumber`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.filterImageGaussian

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1208` hands the work to `filterRecoveryImageGaussian`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/image-descriptors/filterRecoveryImageGaussian.ts:28` was not traced to them across 1 files and 116 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1208` hands the work to `filterRecoveryImageGaussian`. `src/internal/image-descriptors/filterRecoveryImageGaussian.ts:28`: a sigma of 0 or `NaN` gives an all-`NaN` or empty result without a finding (repair: require a finite positive sigma).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1208` hands the work to `filterRecoveryImageGaussian`. A search of its chain (1 files and 116 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1208` hands the work to `filterRecoveryImageGaussian`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-descriptors/filterRecoveryImageGaussian.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryObservation.ts#AutoMovieRecoveryObservation.computeReachableChartBox

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryObservation.ts:1233` hands the work to `computeReachableRecoveryChartBox`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1074` at `src/internal/chart-constraints/computeReachableRecoveryChartBox.ts:58`, `52` at `src/internal/chart-constraints/computeReachableRecoveryChartBox.ts:58`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33` was not traced to them across 5 files and 372 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryObservation.ts:1233` hands the work to `computeReachableRecoveryChartBox`. Every value passes through exact dyadic decomposition, which admits finite numbers only, and the assumed tolerance is noted in the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryObservation.ts:1233` hands the work to `computeReachableRecoveryChartBox`. A search of its chain (5 files and 372 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryObservation.ts:1233` hands the work to `computeReachableRecoveryChartBox`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/chart-constraints/computeReachableRecoveryChartBox.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
