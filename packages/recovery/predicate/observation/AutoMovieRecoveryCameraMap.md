# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.admitCameraMap

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:238` hands the work to `admitRecoveryCameraMap`. Unproven. Some files of the chain cite works, but the origin of numbers such as `6` at `src/internal/camera-calibration/createRecoveryCameraChart.ts:77`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 14 files and 754 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:238` hands the work to `admitRecoveryCameraMap`. Unproven. The chain (14 files and 754 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:238` hands the work to `admitRecoveryCameraMap`. A search of its chain (14 files and 754 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:238` hands the work to `admitRecoveryCameraMap`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-estimation/admitRecoveryCameraMap.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.admitCameraPair

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:251` hands the work to `admitRecoveryCameraPair`. Unproven. Some files of the chain cite works, but the origin of numbers such as `6` at `src/internal/camera-calibration/createRecoveryCameraChart.ts:77`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 10 files and 603 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:251` hands the work to `admitRecoveryCameraPair`. Unproven. The chain (10 files and 603 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:251` hands the work to `admitRecoveryCameraPair`. A search of its chain (10 files and 603 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:251` hands the work to `admitRecoveryCameraPair`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-estimation/admitRecoveryCameraPair.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.admitCameraScene

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:265` hands the work to `admitRecoveryCameraScene`. Unproven. Some files of the chain cite works, but the origin of numbers such as `6` at `src/internal/camera-calibration/createRecoveryCameraChart.ts:77`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 12 files and 720 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:265` hands the work to `admitRecoveryCameraScene`. Unproven. The chain (12 files and 720 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:265` hands the work to `admitRecoveryCameraScene`. A search of its chain (12 files and 720 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:265` hands the work to `admitRecoveryCameraScene`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-estimation/admitRecoveryCameraScene.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createCameraChart

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:277` hands the work to `createRecoveryCameraChart`. No file of its chain cites a work, yet it fixes numbers such as `6` at `src/internal/camera-calibration/createRecoveryCameraChart.ts:77`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:277` hands the work to `createRecoveryCameraChart`. Unproven. The chain (3 files and 154 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:277` hands the work to `createRecoveryCameraChart`. A search of its chain (3 files and 154 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:277` hands the work to `createRecoveryCameraChart`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/createRecoveryCameraChart.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createCameraEstimate

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:289` hands the work to `createRecoveryCameraEstimate`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/camera-estimation/createRecoveryCameraEstimate.ts:309`, `5` at `src/internal/camera-estimation/createRecoveryCameraEstimate.ts:487`, `0.9` at `src/internal/image-calibration/scoreRecoveryCameraResiduals.ts:22`, `9` at `src/internal/camera-pose-estimation/fitRecoveryCameraTurn.ts:19` was not traced to them across 47 files and 4091 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:289` hands the work to `createRecoveryCameraEstimate`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation); `src/internal/image-calibration/measureRecoveryHomographyErrors.ts:30-39`: a `NaN` pixel returns `NaN` instead of `null` (repair: return `null` for any non-finite term); `src/internal/image-calibration/requiredRecoveryCameraTrials.ts:13-17`: an inlier count above the population returns 1 and a sample size of 0 returns 1, where the documented impossible case is `Infinity` (repair: refuse impossible counts); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:289` hands the work to `createRecoveryCameraEstimate`. A search of its chain (47 files and 4091 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:289` hands the work to `createRecoveryCameraEstimate`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-estimation/createRecoveryCameraEstimate.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createCameraMap

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:314` hands the work to `createRecoveryCameraMap`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-4` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:14`, `1e-3` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:15`, `1e-16` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:16`, `1e32` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:17` was not traced to them across 92 files and 9380 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:314` hands the work to `createRecoveryCameraMap`. Its chain reaches parts that accept broken input: `src/internal/image-calibration/requiredRecoveryCameraTrials.ts:13-17`: an inlier count above the population returns 1 and a sample size of 0 returns 1, where the documented impossible case is `Infinity` (repair: refuse impossible counts); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers); `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:314` hands the work to `createRecoveryCameraMap`. A search of its chain (92 files and 9380 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:314` hands the work to `createRecoveryCameraMap`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-estimation/createRecoveryCameraMap.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createCameraScene

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:341` hands the work to `createRecoveryCameraScene`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-4` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:14`, `1e-3` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:15`, `1e-16` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:16`, `1e32` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:17` was not traced to them across 90 files and 9330 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:341` hands the work to `createRecoveryCameraScene`. Its chain reaches parts that accept broken input: `src/internal/image-calibration/requiredRecoveryCameraTrials.ts:13-17`: an inlier count above the population returns 1 and a sample size of 0 returns 1, where the documented impossible case is `Infinity` (repair: refuse impossible counts); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers); `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:341` hands the work to `createRecoveryCameraScene`. A search of its chain (90 files and 9330 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:341` hands the work to `createRecoveryCameraScene`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-estimation/createRecoveryCameraScene.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createImageDirectionSolver

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:371` hands the work to `createRecoveryImageDirectionSolver`. No file of its chain (2 files and 95 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:371` hands the work to `createRecoveryImageDirectionSolver`. `src/internal/camera-calibration/createRecoveryImageDirectionSolver.ts:17,48`: `NaN` passes the guard and builds a solver with a `NaN` ratio (repair: refuse non-finite input).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:371` hands the work to `createRecoveryImageDirectionSolver`. A search of its chain (2 files and 95 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:371` hands the work to `createRecoveryImageDirectionSolver`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/createRecoveryImageDirectionSolver.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createPoseModel

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:384` hands the work to `createRecoveryPoseModel`. No file of its chain (3 files and 113 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:384` hands the work to `createRecoveryPoseModel`. `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:384` hands the work to `createRecoveryPoseModel`. A search of its chain (3 files and 113 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:384` hands the work to `createRecoveryPoseModel`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/createRecoveryPoseModel.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.linearizePoseResiduals

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:398` hands the work to `linearizeRecoveryPoseResiduals`. Unproven. Some files of the chain cite works, but the origin of numbers such as `5` at `src/internal/camera-sparse-fit/linearizeRecoveryPoseResiduals.ts:17`, `5` at `src/internal/camera-sparse-fit/linearizeRecoveryPoseResiduals.ts:61`, `5` at `src/internal/camera-sparse-fit/linearizeRecoveryPoseResiduals.ts:62` was not traced to them across 2 files and 106 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:398` hands the work to `linearizeRecoveryPoseResiduals`. Unproven. The chain (2 files and 106 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:398` hands the work to `linearizeRecoveryPoseResiduals`. A search of its chain (2 files and 106 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:398` hands the work to `linearizeRecoveryPoseResiduals`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/linearizeRecoveryPoseResiduals.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.projectMapPoint

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:413` hands the work to `projectRecoveryMapPoint`. Unproven. The chain (4 files and 189 lines) cites a work, but whether the public declaration names the units, scale sources and limit results was not established. Repair: state them on the public member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:413` hands the work to `projectRecoveryMapPoint`. `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:413` hands the work to `projectRecoveryMapPoint`. A search of its chain (4 files and 189 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:413` hands the work to `projectRecoveryMapPoint`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/projectRecoveryMapPoint.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.refineCameraMap

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:434` hands the work to `refineRecoveryCameraMap`. Unproven. Some files of the chain cite works, but the origin of numbers such as `6` at `src/internal/camera-sparse-fit/refineRecoveryCameraMap.ts:213`, `1.1` at `src/internal/camera-sparse-fit/refineRecoveryCameraMap.ts:421`, `1e-4` at `src/internal/camera-sparse-fit/refineRecoveryCameraMap.ts:442`, `9` at `src/internal/camera-calibration/isRecoveryMapIdentityGauge.ts:8` was not traced to them across 36 files and 2677 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:434` hands the work to `refineRecoveryCameraMap`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation); `src/internal/camera-calibration/differentiateRecoveryMapTangent.ts:18,34`: a `NaN` input returns `NaN` derivatives instead of `null` (repair: return `null` for non-finite input); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates); `src/internal/camera-scene/evaluateRecoveryScenePoint.ts:58-131`: a `NaN` projection never exceeds the running maximum, so `maximumReprojectionPx` is published as 0 (repair: refuse non-finite points and publish `null`). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:434` hands the work to `refineRecoveryCameraMap`. A search of its chain (36 files and 2677 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:434` hands the work to `refineRecoveryCameraMap`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/refineRecoveryCameraMap.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.estimateMapStorage

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:461` hands the work to `estimateRecoveryMapStorage`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/camera-sparse-fit/estimateRecoveryMapStorage.ts:20`, `4` at `src/internal/camera-sparse-fit/estimateRecoveryMapStorage.ts:22`, `5` at `src/internal/camera-calibration/RECOVERY_MAP_CAMERA_SIZES.ts:9`, `6` at `src/internal/camera-calibration/RECOVERY_MAP_CAMERA_SIZES.ts:10`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:461` hands the work to `estimateRecoveryMapStorage`. `src/internal/camera-sparse-fit/estimateRecoveryMapStorage.ts:1`: no input is validated, so negative counts give negative byte estimates (repair: refuse negative and non-finite counts).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:461` hands the work to `estimateRecoveryMapStorage`. A search of its chain (3 files and 58 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:461` hands the work to `estimateRecoveryMapStorage`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/estimateRecoveryMapStorage.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.scaleCameraMap

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:473` hands the work to `scaleRecoveryCameraMap`. No file of its chain (1 files and 64 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:473` hands the work to `scaleRecoveryCameraMap`. `src/internal/camera-sparse-fit/scaleRecoveryCameraMap.ts:36`: a `NaN` length yields a `NaN` map (repair: refuse a non-finite length).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:473` hands the work to `scaleRecoveryCameraMap`. A search of its chain (1 files and 64 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:473` hands the work to `scaleRecoveryCameraMap`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/scaleRecoveryCameraMap.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.solveMapDesign

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:489` hands the work to `solveRecoveryMapDesign`. No file of its chain (7 files and 259 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:489` hands the work to `solveRecoveryMapDesign`. `src/internal/camera-sparse-fit/solveRecoveryMapDesign.ts:20`: a `NaN` damping passes `damping < 0` (repair: require a finite nonnegative damping).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:489` hands the work to `solveRecoveryMapDesign`. A search of its chain (7 files and 259 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:489` hands the work to `solveRecoveryMapDesign`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/solveRecoveryMapDesign.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.solveMapJointStep

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:505` hands the work to `solveRecoveryMapJointStep`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/camera-sparse-fit/createRecoveryMapTriangularMetric.ts:50`, `4` at `src/internal/camera-sparse-fit/prepareRecoveryMapJointBlocks.ts:23`, `4` at `src/internal/camera-sparse-fit/prepareRecoveryMapJointBlocks.ts:31` was not traced to them across 14 files and 878 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:505` hands the work to `solveRecoveryMapJointStep`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/validateRecoveryMapMetricScales.ts:13,24`: `NaN` scales are accepted (repair: require `> 0` positively, not reject `<= 0`); `src/internal/camera-sparse-fit/validateRecoveryMapMetricRow.ts:12`: `NaN` indices and values are accepted (repair: require finite entries); `src/internal/camera-sparse-fit/prepareRecoveryMapJointBlocks.ts:58,73`: `NaN` Jacobian entries pass the scale and rank guards (repair: require finite blocks). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:505` hands the work to `solveRecoveryMapJointStep`. A search of its chain (14 files and 878 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:505` hands the work to `solveRecoveryMapJointStep`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/solveRecoveryMapJointStep.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.stepRelativePose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:528` hands the work to `stepRecoveryRelativePose`. No file of its chain cites a work, yet it fixes numbers such as `5` at `src/internal/camera-calibration/stepRecoveryRelativePose.ts:16`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:19`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:20`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:21`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:528` hands the work to `stepRecoveryRelativePose`. Unproven. The chain (3 files and 98 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:528` hands the work to `stepRecoveryRelativePose`. A search of its chain (3 files and 98 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:528` hands the work to `stepRecoveryRelativePose`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/stepRecoveryRelativePose.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.collectSceneSupport

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:542` hands the work to `collectRecoverySceneSupport`. No file of its chain (1 files and 32 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:542` hands the work to `collectRecoverySceneSupport`. Unproven. The chain (1 files and 32 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:542` hands the work to `collectRecoverySceneSupport`. A search of its chain (1 files and 32 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:542` hands the work to `collectRecoverySceneSupport`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-scene/collectRecoverySceneSupport.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.completeSceneCheckpoint

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:558` hands the work to `completeRecoverySceneCheckpoint`. Unproven. Some files of the chain cite works, but the origin of numbers such as `6` at `src/internal/camera-sparse-fit/refineRecoveryCameraMap.ts:213`, `1.1` at `src/internal/camera-sparse-fit/refineRecoveryCameraMap.ts:421`, `1e-4` at `src/internal/camera-sparse-fit/refineRecoveryCameraMap.ts:442`, `9` at `src/internal/camera-calibration/isRecoveryMapIdentityGauge.ts:8` was not traced to them across 42 files and 3332 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:558` hands the work to `completeRecoverySceneCheckpoint`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation); `src/internal/camera-calibration/differentiateRecoveryMapTangent.ts:18,34`: a `NaN` input returns `NaN` derivatives instead of `null` (repair: return `null` for non-finite input); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates); `src/internal/camera-scene/evaluateRecoveryScenePoint.ts:58-131`: a `NaN` projection never exceeds the running maximum, so `maximumReprojectionPx` is published as 0 (repair: refuse non-finite points and publish `null`). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:558` hands the work to `completeRecoverySceneCheckpoint`. A search of its chain (42 files and 3332 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:558` hands the work to `completeRecoverySceneCheckpoint`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-scene/completeRecoverySceneCheckpoint.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.evaluateScenePoint

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:603` hands the work to `evaluateRecoveryScenePoint`. Unproven. Some files of the chain cite works, but the origin of numbers such as `8` at `src/internal/camera-scene/evaluateRecoveryScenePoint.ts:35` was not traced to them across 5 files and 338 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:603` hands the work to `evaluateRecoveryScenePoint`. `src/internal/camera-calibration/projectRecoveryMapPoint.ts` returns `null` for non-finite coordinates or nonpositive depth (and throws `RecoverySolverRefusal` on coordinate/derivative overflow), and `src/internal/camera-scene/evaluateRecoveryScenePoint.ts` checks reprojection error, ray norms, parallax, and policy thresholds positively so `NaN` points, pixels, or policies are refused and never publish `0 px` (`maximumReprojectionPx: null`), verified in `src/internal/camera-scene/evaluateRecoveryScenePoint.test.ts` and `src/internal/camera-calibration/projectRecoveryMapPoint.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:603` hands the work to `evaluateRecoveryScenePoint`. A search of its chain (5 files and 338 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:603` hands the work to `evaluateRecoveryScenePoint`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-scene/evaluateRecoveryScenePoint.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.growSceneLandmarks

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:631` hands the work to `growRecoverySceneLandmarks`. Unproven. Some files of the chain cite works, but the origin of numbers such as `8` at `src/internal/camera-scene/evaluateRecoveryScenePoint.ts:35` was not traced to them across 10 files and 685 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:631` hands the work to `growRecoverySceneLandmarks`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates); `src/internal/camera-scene/evaluateRecoveryScenePoint.ts:58-131`: a `NaN` projection never exceeds the running maximum, so `maximumReprojectionPx` is published as 0 (repair: refuse non-finite points and publish `null`). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:631` hands the work to `growRecoverySceneLandmarks`. A search of its chain (10 files and 685 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:631` hands the work to `growRecoverySceneLandmarks`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-scene/growRecoverySceneLandmarks.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.factorMapMetric

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:659` hands the work to `factorRecoveryMapMetric`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/camera-sparse-fit/createRecoveryMapTriangularMetric.ts:50`, `4` at `src/internal/camera-sparse-fit/prepareRecoveryMapJointBlocks.ts:23`, `4` at `src/internal/camera-sparse-fit/prepareRecoveryMapJointBlocks.ts:31` was not traced to them across 11 files and 694 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:659` hands the work to `factorRecoveryMapMetric`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/validateRecoveryMapMetricScales.ts:13,24`: `NaN` scales are accepted (repair: require `> 0` positively, not reject `<= 0`); `src/internal/camera-sparse-fit/validateRecoveryMapMetricRow.ts:12`: `NaN` indices and values are accepted (repair: require finite entries); `src/internal/camera-sparse-fit/prepareRecoveryMapJointBlocks.ts:58,73`: `NaN` Jacobian entries pass the scale and rank guards (repair: require finite blocks). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:659` hands the work to `factorRecoveryMapMetric`. A search of its chain (11 files and 694 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:659` hands the work to `factorRecoveryMapMetric`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/factorRecoveryMapMetric.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createMapMetric

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:674` hands the work to `createRecoveryMapMetric`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/camera-sparse-fit/createRecoveryMapTriangularMetric.ts:50`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:674` hands the work to `createRecoveryMapMetric`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/validateRecoveryMapMetricScales.ts:13,24`: `NaN` scales are accepted (repair: require `> 0` positively, not reject `<= 0`); `src/internal/camera-sparse-fit/validateRecoveryMapMetricRow.ts:12`: `NaN` indices and values are accepted (repair: require finite entries). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:674` hands the work to `createRecoveryMapMetric`. A search of its chain (7 files and 356 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:674` hands the work to `createRecoveryMapMetric`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/createRecoveryMapMetric.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createMapTriangularMetric

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:695` hands the work to `createRecoveryMapTriangularMetric`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/camera-sparse-fit/createRecoveryMapTriangularMetric.ts:50`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:695` hands the work to `createRecoveryMapTriangularMetric`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/validateRecoveryMapMetricScales.ts:13,24`: `NaN` scales are accepted (repair: require `> 0` positively, not reject `<= 0`); `src/internal/camera-sparse-fit/validateRecoveryMapMetricRow.ts:12`: `NaN` indices and values are accepted (repair: require finite entries). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:695` hands the work to `createRecoveryMapTriangularMetric`. A search of its chain (5 files and 311 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:695` hands the work to `createRecoveryMapTriangularMetric`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/createRecoveryMapTriangularMetric.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.describeSceneRegistration

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:715` hands the work to `describeRecoverySceneRegistration`. No file of its chain (1 files and 82 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:715` hands the work to `describeRecoverySceneRegistration`. Unproven. The chain (1 files and 82 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:715` hands the work to `describeRecoverySceneRegistration`. A search of its chain (1 files and 82 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:715` hands the work to `describeRecoverySceneRegistration`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-scene/describeRecoverySceneRegistration.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.differentiateMapProjection

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:729` hands the work to `differentiateRecoveryMapProjection`. Unproven. Some files of the chain cite works, but the origin of numbers such as `9` at `src/internal/camera-calibration/differentiateRecoveryMapProjection.ts:27`, `9` at `src/internal/camera-calibration/differentiateRecoveryMapProjection.ts:30`, `6` at `src/internal/camera-calibration/differentiateRecoveryMapProjection.ts:40`, `5` at `src/internal/camera-calibration/differentiateRecoveryMapProjection.ts:40` was not traced to them across 5 files and 349 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:729` hands the work to `differentiateRecoveryMapProjection`. `src/internal/camera-calibration/differentiateRecoveryMapProjection.ts:46-55`: a `NaN` depth passes `q[2] <= 0` and `NaN` derivatives are returned instead of `null` (repair: return `null` for non-finite input); `src/internal/camera-calibration/differentiateRecoveryMapTangent.ts:18,34`: a `NaN` input returns `NaN` derivatives instead of `null` (repair: return `null` for non-finite input).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:729` hands the work to `differentiateRecoveryMapProjection`. A search of its chain (5 files and 349 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:729` hands the work to `differentiateRecoveryMapProjection`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/differentiateRecoveryMapProjection.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.factorMapDesign

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:744` hands the work to `factorRecoveryMapDesign`. No file of its chain (4 files and 124 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:744` hands the work to `factorRecoveryMapDesign`. Unproven. The chain (4 files and 124 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:744` hands the work to `factorRecoveryMapDesign`. A search of its chain (4 files and 124 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:744` hands the work to `factorRecoveryMapDesign`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/factorRecoveryMapDesign.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.isMapIdentityGauge

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:757` hands the work to `isRecoveryMapIdentityGauge`. No file of its chain cites a work, yet it fixes numbers such as `9` at `src/internal/camera-calibration/isRecoveryMapIdentityGauge.ts:8`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:757` hands the work to `isRecoveryMapIdentityGauge`. It compares a pose with the identity exactly and returns a boolean, so any non-finite entry answers `false`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:757` hands the work to `isRecoveryMapIdentityGauge`. A search of its chain (1 files and 24 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:757` hands the work to `isRecoveryMapIdentityGauge`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.prepareMapJointBlocks

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:768` hands the work to `prepareRecoveryMapJointBlocks`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/camera-sparse-fit/prepareRecoveryMapJointBlocks.ts:23`, `4` at `src/internal/camera-sparse-fit/prepareRecoveryMapJointBlocks.ts:31` was not traced to them across 3 files and 258 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:768` hands the work to `prepareRecoveryMapJointBlocks`. `src/internal/camera-sparse-fit/prepareRecoveryMapJointBlocks.ts:58,73`: `NaN` Jacobian entries pass the scale and rank guards (repair: require finite blocks).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:768` hands the work to `prepareRecoveryMapJointBlocks`. A search of its chain (3 files and 258 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:768` hands the work to `prepareRecoveryMapJointBlocks`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/prepareRecoveryMapJointBlocks.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.stepMapPose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:789` hands the work to `stepRecoveryMapPose`. No file of its chain cites a work, yet it fixes numbers such as `6` at `src/internal/camera-calibration/stepRecoveryMapPose.ts:10`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:19`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:20`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:21`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:789` hands the work to `stepRecoveryMapPose`. Unproven. The chain (2 files and 58 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:789` hands the work to `stepRecoveryMapPose`. A search of its chain (2 files and 58 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:789` hands the work to `stepRecoveryMapPose`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.stepMapSeedPose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:802` hands the work to `stepRecoveryMapSeedPose`. No file of its chain cites a work, yet it fixes numbers such as `5` at `src/internal/camera-calibration/stepRecoveryRelativePose.ts:16`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:19`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:20`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:21`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:802` hands the work to `stepRecoveryMapSeedPose`. Unproven. The chain (4 files and 128 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:802` hands the work to `stepRecoveryMapSeedPose`. A search of its chain (4 files and 128 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:802` hands the work to `stepRecoveryMapSeedPose`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/stepRecoveryMapSeedPose.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.updateRegularization

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:816` hands the work to `updateRecoveryRegularization`. Unproven. The chain (1 files and 78 lines) cites a work, but whether the public declaration names the units, scale sources and limit results was not established. Repair: state them on the public member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:816` hands the work to `updateRecoveryRegularization`. Finite positive previous damping is required positively (throwing for `<= 0`, `Infinity`, or `NaN`), and finite positive actual/predicted decreases, agreement ratio, and updated damping are checked positively (`src/internal/camera-sparse-fit/updateRecoveryRegularization.ts`), returning `supported: false` with the previous damping on any unsupported or `NaN` decrease, verified in `src/internal/camera-sparse-fit/updateRecoveryRegularization.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:816` hands the work to `updateRecoveryRegularization`. A search of its chain (1 files and 78 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:816` hands the work to `updateRecoveryRegularization`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/updateRecoveryRegularization.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createMapTangent

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:833` hands the work to `createRecoveryMapTangent`. No file of its chain (2 files and 54 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:833` hands the work to `createRecoveryMapTangent`. Finite nonzero translation length is required positively (`src/internal/camera-calibration/createRecoveryMapTangent.ts`), refusing zero, infinite, and `NaN` translations with `RecoverySolverRefusal("singular", ...)`, verified in `src/internal/camera-calibration/createRecoveryMapTangent.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:833` hands the work to `createRecoveryMapTangent`. A search of its chain (2 files and 54 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:833` hands the work to `createRecoveryMapTangent`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/createRecoveryMapTangent.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.differentiateMapTangent

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:845` hands the work to `differentiateRecoveryMapTangent`. No file of its chain (1 files and 40 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:845` hands the work to `differentiateRecoveryMapTangent`. `src/internal/camera-calibration/differentiateRecoveryMapTangent.ts:18,34`: a `NaN` input returns `NaN` derivatives instead of `null` (repair: return `null` for non-finite input).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:845` hands the work to `differentiateRecoveryMapTangent`. A search of its chain (1 files and 40 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:845` hands the work to `differentiateRecoveryMapTangent`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/differentiateRecoveryMapTangent.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.isCameraNumericalRefusal

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:857` hands the work to `readRecoverySolverRefusal`. No file of its chain (2 files and 43 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:857` hands the work to `readRecoverySolverRefusal`. Unproven. The chain (2 files and 43 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:857` hands the work to `readRecoverySolverRefusal`. A search of its chain (2 files and 43 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:857` hands the work to `readRecoverySolverRefusal`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/operation-results/readRecoverySolverRefusal.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.validateMapMetricScales

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:866` hands the work to `validateRecoveryMapMetricScaleSet`. No file of its chain (2 files and 43 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:866` hands the work to `validateRecoveryMapMetricScaleSet`. `src/internal/camera-calibration/validateRecoveryMapMetricScales.ts:13,24`: `NaN` scales are accepted (repair: require `> 0` positively, not reject `<= 0`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:866` hands the work to `validateRecoveryMapMetricScaleSet`. A search of its chain (2 files and 43 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:866` hands the work to `validateRecoveryMapMetricScaleSet`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.validateMapMetricRow

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:877` hands the work to `validateRecoveryMapMetricRow`. No file of its chain (1 files and 16 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:877` hands the work to `validateRecoveryMapMetricRow`. `src/internal/camera-sparse-fit/validateRecoveryMapMetricRow.ts:12`: `NaN` indices and values are accepted (repair: require finite entries).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:877` hands the work to `validateRecoveryMapMetricRow`. A search of its chain (1 files and 16 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:877` hands the work to `validateRecoveryMapMetricRow`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.refineWithinLimits

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:891` hands the work to `refineRecoveryLimitedState`. Unproven. Some files of the chain cite works, but the origin of numbers such as `30` at `src/internal/least-squares/refineRecoveryLimitedState.ts:87`, `1e-4` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:14`, `1e-3` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:15`, `1e-16` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:16` was not traced to them across 12 files and 689 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:891` hands the work to `refineRecoveryLimitedState`. Its chain reaches parts that accept broken input: `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:891` hands the work to `refineRecoveryLimitedState`. A search of its chain (12 files and 689 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:891` hands the work to `refineRecoveryLimitedState`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/least-squares/refineRecoveryLimitedState.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.refineFeasibleState

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:915` hands the work to `refineRecoveryFeasibleState`. Unproven. Some files of the chain cite works, but the origin of numbers such as `2.5` at `src/internal/camera-constraints/chooseRecoverySqpTightening.ts:126`, `4` at `src/internal/camera-constraints/mixRecoveryFeasibleSqpStep.ts:91`, `16` at `src/internal/camera-constraints/mixRecoveryFeasibleSqpStep.ts:91`, `1e-4` at `src/internal/camera-constraints/selectRecoveryFeasibleTrial.ts:64` was not traced to them across 11 files and 1465 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:915` hands the work to `refineRecoveryFeasibleState`. Unproven. The chain (11 files and 1465 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:915` hands the work to `refineRecoveryFeasibleState`. A search of its chain (11 files and 1465 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:915` hands the work to `refineRecoveryFeasibleState`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-constraints/refineRecoveryFeasibleState.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createFeasibleDiagnostics

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:938` hands the work to `createRecoveryFeasibleDiagnostics`. No file of its chain (2 files and 188 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:938` hands the work to `createRecoveryFeasibleDiagnostics`. Unproven. The chain (2 files and 188 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:938` hands the work to `createRecoveryFeasibleDiagnostics`. A search of its chain (2 files and 188 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:938` hands the work to `createRecoveryFeasibleDiagnostics`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.linearizeFeasibleMap

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:951` hands the work to `linearizeRecoveryFeasibleMap`. Unproven. Some files of the chain cite works, but the origin of numbers such as `5` at `src/internal/camera-calibration/RECOVERY_MAP_CAMERA_SIZES.ts:9`, `6` at `src/internal/camera-calibration/RECOVERY_MAP_CAMERA_SIZES.ts:10` was not traced to them across 12 files and 488 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:951` hands the work to `linearizeRecoveryFeasibleMap`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation); `src/internal/camera-calibration/differentiateRecoveryMapTangent.ts:18,34`: a `NaN` input returns `NaN` derivatives instead of `null` (repair: return `null` for non-finite input); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:951` hands the work to `linearizeRecoveryFeasibleMap`. A search of its chain (12 files and 488 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:951` hands the work to `linearizeRecoveryFeasibleMap`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/linearizeRecoveryFeasibleMap.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.assembleMapCurvature

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:965` hands the work to `assembleRecoveryMapCurvature`. Unproven. Some files of the chain cite works, but the origin of numbers such as `5` at `src/internal/camera-calibration/RECOVERY_MAP_CAMERA_SIZES.ts:9`, `6` at `src/internal/camera-calibration/RECOVERY_MAP_CAMERA_SIZES.ts:10`, `9` at `src/internal/camera-calibration/differentiateRecoveryMapProjection.ts:27`, `9` at `src/internal/camera-calibration/differentiateRecoveryMapProjection.ts:30` was not traced to them across 12 files and 649 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:965` hands the work to `assembleRecoveryMapCurvature`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation); `src/internal/camera-calibration/differentiateRecoveryMapProjection.ts:46-55`: a `NaN` depth passes `q[2] <= 0` and `NaN` derivatives are returned instead of `null` (repair: return `null` for non-finite input); `src/internal/camera-calibration/differentiateRecoveryMapTangent.ts:18,34`: a `NaN` input returns `NaN` derivatives instead of `null` (repair: return `null` for non-finite input); `src/internal/camera-calibration/validateRecoveryMapMetricScales.ts:13,24`: `NaN` scales are accepted (repair: require `> 0` positively, not reject `<= 0`). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:965` hands the work to `assembleRecoveryMapCurvature`. A search of its chain (12 files and 649 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:965` hands the work to `assembleRecoveryMapCurvature`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/assembleRecoveryMapCurvature.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.factorMapCurvature

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:989` hands the work to `factorRecoveryMapCurvature`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/camera-sparse-fit/createRecoveryMapTriangularMetric.ts:50`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:989` hands the work to `factorRecoveryMapCurvature`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/validateRecoveryMapMetricScales.ts:13,24`: `NaN` scales are accepted (repair: require `> 0` positively, not reject `<= 0`); `src/internal/camera-sparse-fit/validateRecoveryMapMetricRow.ts:12`: `NaN` indices and values are accepted (repair: require finite entries). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:989` hands the work to `factorRecoveryMapCurvature`. A search of its chain (6 files and 451 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:989` hands the work to `factorRecoveryMapCurvature`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-sparse-fit/factorRecoveryMapCurvature.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.predictMapDecrease

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:1010` hands the work to `predictRecoveryMapDecrease`. No file of its chain (1 files and 57 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:1010` hands the work to `predictRecoveryMapDecrease`. `src/internal/camera-constraints/predictRecoveryMapDecrease.ts:51`: `NaN` is returned instead of `null` (repair: return `null` for a non-finite prediction).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:1010` hands the work to `predictRecoveryMapDecrease`. A search of its chain (1 files and 57 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:1010` hands the work to `predictRecoveryMapDecrease`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-constraints/predictRecoveryMapDecrease.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.solveFeasibleDirection

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:1024` hands the work to `solveRecoveryFeasibleDirection`. Unproven. Some files of the chain cite works, but the origin of numbers such as `64` at `src/internal/camera-constraints/solveRecoveryFeasibleDirection.ts:106`, `64` at `src/internal/camera-constraints/solveRecoveryFeasibleDirection.ts:143`, `64` at `src/internal/camera-constraints/solveRecoveryFeasibleDirection.ts:154`, `4` at `src/internal/camera-constraints/measureRecoveryFeasibleArithmetic.ts:103` was not traced to them across 2 files and 309 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:1024` hands the work to `solveRecoveryFeasibleDirection`. Unproven. The chain (2 files and 309 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:1024` hands the work to `solveRecoveryFeasibleDirection`. A search of its chain (2 files and 309 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:1024` hands the work to `solveRecoveryFeasibleDirection`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-constraints/solveRecoveryFeasibleDirection.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.measureFeasibleArithmetic

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:1046` hands the work to `measureRecoveryFeasibleArithmetic`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/camera-constraints/measureRecoveryFeasibleArithmetic.ts:103`, `4` at `src/internal/camera-constraints/measureRecoveryFeasibleArithmetic.ts:105` was not traced to them across 1 files and 117 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:1046` hands the work to `measureRecoveryFeasibleArithmetic`. Unproven. The chain (1 files and 117 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:1046` hands the work to `measureRecoveryFeasibleArithmetic`. A search of its chain (1 files and 117 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:1046` hands the work to `measureRecoveryFeasibleArithmetic`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-constraints/measureRecoveryFeasibleArithmetic.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.createFeasibleSqpArc

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:1061` hands the work to `createRecoveryFeasibleSqpArc`. Unproven. Some files of the chain cite works, but the origin of numbers such as `2.5` at `src/internal/camera-constraints/chooseRecoverySqpTightening.ts:126`, `4` at `src/internal/camera-constraints/mixRecoveryFeasibleSqpStep.ts:91`, `16` at `src/internal/camera-constraints/mixRecoveryFeasibleSqpStep.ts:91` was not traced to them across 7 files and 705 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:1061` hands the work to `createRecoveryFeasibleSqpArc`. Unproven. The chain (7 files and 705 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:1061` hands the work to `createRecoveryFeasibleSqpArc`. A search of its chain (7 files and 705 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:1061` hands the work to `createRecoveryFeasibleSqpArc`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-constraints/createRecoveryFeasibleSqpArc.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.mixFeasibleSqpStep

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:1083` hands the work to `mixRecoveryFeasibleSqpStep`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/camera-constraints/mixRecoveryFeasibleSqpStep.ts:91`, `16` at `src/internal/camera-constraints/mixRecoveryFeasibleSqpStep.ts:91`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:1083` hands the work to `mixRecoveryFeasibleSqpStep`. Unproven. The chain (2 files and 135 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:1083` hands the work to `mixRecoveryFeasibleSqpStep`. A search of its chain (2 files and 135 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:1083` hands the work to `mixRecoveryFeasibleSqpStep`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-constraints/mixRecoveryFeasibleSqpStep.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.chooseSqpTightening

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:1098` hands the work to `chooseRecoverySqpTightening`. Unproven. Some files of the chain cite works, but the origin of numbers such as `2.5` at `src/internal/camera-constraints/chooseRecoverySqpTightening.ts:126` was not traced to them across 1 files and 127 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:1098` hands the work to `chooseRecoverySqpTightening`. Unproven. The chain (1 files and 127 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:1098` hands the work to `chooseRecoverySqpTightening`. A search of its chain (1 files and 127 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:1098` hands the work to `chooseRecoverySqpTightening`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-constraints/chooseRecoverySqpTightening.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryCameraMap.ts#AutoMovieRecoveryCameraMap.selectFeasibleTrial

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryCameraMap.ts:1122` hands the work to `selectRecoveryFeasibleTrial`. No file of its chain cites a work, yet it fixes numbers such as `1e-4` at `src/internal/camera-constraints/selectRecoveryFeasibleTrial.ts:64`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryCameraMap.ts:1122` hands the work to `selectRecoveryFeasibleTrial`. Unproven. The chain (1 files and 166 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryCameraMap.ts:1122` hands the work to `selectRecoveryFeasibleTrial`. A search of its chain (1 files and 166 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryCameraMap.ts:1122` hands the work to `selectRecoveryFeasibleTrial`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-constraints/selectRecoveryFeasibleTrial.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
