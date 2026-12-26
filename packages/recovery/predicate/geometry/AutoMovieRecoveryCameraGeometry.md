# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.fitEpipolarMatrix

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:97` hands the work to `fitRecoveryEpipolarMatrix`. Unproven. Some files of the chain cite works, but the origin of numbers such as `8` at `src/internal/image-calibration/fitRecoveryEpipolarMatrix.ts:38`, `6` at `src/internal/image-calibration/fitRecoveryEpipolarMatrix.ts:79`, `6` at `src/internal/image-calibration/fitRecoveryEpipolarMatrix.ts:80`, `9` at `src/internal/image-calibration/fitRecoveryEpipolarMatrix.ts:80` was not traced to them across 5 files and 264 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:97` hands the work to `fitRecoveryEpipolarMatrix`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/normalizeRecoveryImagePoints.ts:52-58`: a `NaN` pixel returns success with `NaN` normalized points (repair: refuse non-finite pixels by path). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:97` hands the work to `fitRecoveryEpipolarMatrix`. A search of its chain (5 files and 264 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:97` hands the work to `fitRecoveryEpipolarMatrix`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-calibration/fitRecoveryEpipolarMatrix.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.fitHomography

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:112` hands the work to `fitRecoveryHomography`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/image-calibration/fitRecoveryHomography.ts:38`, `6` at `src/internal/image-calibration/fitRecoveryHomography.ts:92`, `6` at `src/internal/image-calibration/fitRecoveryHomography.ts:92`, `9` at `src/internal/image-calibration/fitRecoveryHomography.ts:92` was not traced to them across 5 files and 265 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:112` hands the work to `fitRecoveryHomography`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/normalizeRecoveryImagePoints.ts:52-58`: a `NaN` pixel returns success with `NaN` normalized points (repair: refuse non-finite pixels by path). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:112` hands the work to `fitRecoveryHomography`. A search of its chain (5 files and 265 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:112` hands the work to `fitRecoveryHomography`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-calibration/fitRecoveryHomography.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.measureEpipolarErrors

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:127` hands the work to `measureRecoveryEpipolarErrors`. No file of its chain (1 files and 55 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:127` hands the work to `measureRecoveryEpipolarErrors`. Matrix length (9) and paired input counts are refused by error, and non-finite or zero-normal epipolar lines and non-finite residuals return `null` (`src/internal/image-calibration/measureRecoveryEpipolarErrors.ts`), verified in `src/internal/image-calibration/measureRecoveryEpipolarErrors.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:127` hands the work to `measureRecoveryEpipolarErrors`. A search of its chain (1 files and 55 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:127` hands the work to `measureRecoveryEpipolarErrors`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-calibration/measureRecoveryEpipolarErrors.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.measureHomographyErrors

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:140` hands the work to `measureRecoveryHomographyErrors`. No file of its chain (3 files and 86 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:140` hands the work to `measureRecoveryHomographyErrors`. Unpaired inputs throw, and projective-infinity, overflowing, or non-finite forward/backward transfers return `null` (`src/internal/image-calibration/measureRecoveryHomographyErrors.ts`), verified in `src/internal/image-calibration/measureRecoveryHomographyErrors.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:140` hands the work to `measureRecoveryHomographyErrors`. A search of its chain (3 files and 86 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:140` hands the work to `measureRecoveryHomographyErrors`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-calibration/measureRecoveryHomographyErrors.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.scoreCameraResiduals

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:153` hands the work to `scoreRecoveryCameraResiduals`. Unproven. Some files of the chain cite works, but the origin of numbers such as `0.9` at `src/internal/image-calibration/scoreRecoveryCameraResiduals.ts:22` was not traced to them across 1 files and 36 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:153` hands the work to `scoreRecoveryCameraResiduals`. Unproven. The chain (1 files and 36 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:153` hands the work to `scoreRecoveryCameraResiduals`. A search of its chain (1 files and 36 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:153` hands the work to `scoreRecoveryCameraResiduals`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-calibration/scoreRecoveryCameraResiduals.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.requiredCameraTrials

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:166` hands the work to `requiredRecoveryCameraTrials`. Unproven. The chain (2 files and 41 lines) cites a work, but whether the public declaration names the units, scale sources and limit results was not established. Repair: state them on the public member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:166` hands the work to `requiredRecoveryCameraTrials`. Safe integer counts (`1 <= sampleSize <= inliers <= population`) and confidence in `[0, 1)` are required positively (`src/internal/image-calibration/requiredRecoveryCameraTrials.ts`); impossible counts (including `inliers > population`, `sampleSize === 0`), non-finite values, certainty, and unrepresentable counts return `Infinity`, verified in `src/internal/image-calibration/requiredRecoveryCameraTrials.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:166` hands the work to `requiredRecoveryCameraTrials`. A search of its chain (2 files and 41 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:166` hands the work to `requiredRecoveryCameraTrials`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-calibration/requiredRecoveryCameraTrials.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.refineEpipolarModel

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:186` hands the work to `refineRecoveryEpipolarModel`. Unproven. Some files of the chain cite works, but the origin of numbers such as `5` at `src/internal/camera-pose-estimation/refineRecoveryEpipolarModel.ts:100`, `5` at `src/internal/camera-pose-estimation/refineRecoveryCameraPose.ts:144`, `5` at `src/internal/camera-calibration/stepRecoveryRelativePose.ts:16`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:19` was not traced to them across 28 files and 1727 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:186` hands the work to `refineRecoveryEpipolarModel`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation); `src/internal/image-calibration/measureRecoveryEpipolarErrors.ts:44`: a `NaN` matrix or pixel returns `NaN` residuals instead of `null`, and the matrix length is not checked (repair: return `null` for any non-finite term); `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:186` hands the work to `refineRecoveryEpipolarModel`. A search of its chain (28 files and 1727 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:186` hands the work to `refineRecoveryEpipolarModel`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-pose-estimation/refineRecoveryEpipolarModel.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.sampleCameraIndices

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:214` hands the work to `sampleRecoveryCameraIndices`. No file of its chain (1 files and 42 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:214` hands the work to `sampleRecoveryCameraIndices`. Safe integer `population`, `sampleSize`, `seed`, `domain`, and `trial` bounds are required positively (`src/internal/image-calibration/sampleRecoveryCameraIndices.ts`), refusing malformed or `NaN` identities by throwing, verified in `src/internal/image-calibration/sampleRecoveryCameraIndices.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:214` hands the work to `sampleRecoveryCameraIndices`. A search of its chain (1 files and 42 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:214` hands the work to `sampleRecoveryCameraIndices`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-calibration/sampleRecoveryCameraIndices.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.selectCameraPose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:236` hands the work to `selectRecoveryCameraPose`. Unproven. Some files of the chain cite works, but the origin of numbers such as `16` at `src/internal/camera-calibration/triangulateRecoveryCameraPoint.ts:128`, `6` at `src/internal/image-calibration/calibrateRecoveryEpipolarMatrix.ts:44`, `6` at `src/internal/image-calibration/calibrateRecoveryEpipolarMatrix.ts:44`, `9` at `src/internal/image-calibration/calibrateRecoveryEpipolarMatrix.ts:44` was not traced to them across 6 files and 455 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:236` hands the work to `selectRecoveryCameraPose`. Unproven. The chain (6 files and 455 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:236` hands the work to `selectRecoveryCameraPose`. A search of its chain (6 files and 455 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:236` hands the work to `selectRecoveryCameraPose`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-pose-estimation/selectRecoveryCameraPose.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.calibrateEpipolarMatrix

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:262` hands the work to `calibrateRecoveryEpipolarMatrix`. Unproven. Some files of the chain cite works, but the origin of numbers such as `6` at `src/internal/image-calibration/calibrateRecoveryEpipolarMatrix.ts:44`, `6` at `src/internal/image-calibration/calibrateRecoveryEpipolarMatrix.ts:44`, `9` at `src/internal/image-calibration/calibrateRecoveryEpipolarMatrix.ts:44` was not traced to them across 3 files and 167 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:262` hands the work to `calibrateRecoveryEpipolarMatrix`. Unproven. The chain (3 files and 167 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:262` hands the work to `calibrateRecoveryEpipolarMatrix`. A search of its chain (3 files and 167 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:262` hands the work to `calibrateRecoveryEpipolarMatrix`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-calibration/calibrateRecoveryEpipolarMatrix.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.fitEpipolarConsensus

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:283` hands the work to `fitRecoveryEpipolarConsensus`. Unproven. Some files of the chain cite works, but the origin of numbers such as `5` at `src/internal/camera-pose-estimation/fitRecoveryEpipolarConsensus.ts:224`, `5` at `src/internal/camera-pose-estimation/refineRecoveryEpipolarModel.ts:100`, `5` at `src/internal/camera-pose-estimation/refineRecoveryCameraPose.ts:144`, `5` at `src/internal/camera-calibration/stepRecoveryRelativePose.ts:16` was not traced to them across 35 files and 2809 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:283` hands the work to `fitRecoveryEpipolarConsensus`. Its chain reaches parts that accept broken input: `src/internal/image-calibration/requiredRecoveryCameraTrials.ts:13-17`: an inlier count above the population returns 1 and a sample size of 0 returns 1, where the documented impossible case is `Infinity` (repair: refuse impossible counts); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers); `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation); `src/internal/image-calibration/measureRecoveryEpipolarErrors.ts:44`: a `NaN` matrix or pixel returns `NaN` residuals instead of `null`, and the matrix length is not checked (repair: return `null` for any non-finite term). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:283` hands the work to `fitRecoveryEpipolarConsensus`. A search of its chain (35 files and 2809 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:283` hands the work to `fitRecoveryEpipolarConsensus`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-pose-estimation/fitRecoveryEpipolarConsensus.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.fitHomographyConsensus

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:316` hands the work to `fitRecoveryHomographyConsensus`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/camera-pose-estimation/fitRecoveryHomographyConsensus.ts:43`, `4` at `src/internal/camera-pose-estimation/fitRecoveryHomographyConsensus.ts:54`, `4` at `src/internal/camera-pose-estimation/fitRecoveryHomographyConsensus.ts:79`, `4` at `src/internal/camera-pose-estimation/fitRecoveryHomographyConsensus.ts:115` was not traced to them across 13 files and 651 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:316` hands the work to `fitRecoveryHomographyConsensus`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/normalizeRecoveryImagePoints.ts:52-58`: a `NaN` pixel returns success with `NaN` normalized points (repair: refuse non-finite pixels by path); `src/internal/image-calibration/measureRecoveryHomographyErrors.ts:30-39`: a `NaN` pixel returns `NaN` instead of `null` (repair: return `null` for any non-finite term); `src/internal/image-calibration/requiredRecoveryCameraTrials.ts:13-17`: an inlier count above the population returns 1 and a sample size of 0 returns 1, where the documented impossible case is `Infinity` (repair: refuse impossible counts); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:316` hands the work to `fitRecoveryHomographyConsensus`. A search of its chain (13 files and 651 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:316` hands the work to `fitRecoveryHomographyConsensus`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-pose-estimation/fitRecoveryHomographyConsensus.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.fitResectionConsensus

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:347` hands the work to `fitRecoveryResectionConsensus`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-4` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:14`, `1e-3` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:15`, `1e-16` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:16`, `1e32` at `src/internal/least-squares/RECOVERY_LEAST_SQUARES_RULES.ts:17` was not traced to them across 27 files and 2098 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:347` hands the work to `fitRecoveryResectionConsensus`. Its chain reaches parts that accept broken input: `src/internal/image-calibration/requiredRecoveryCameraTrials.ts:13-17`: an inlier count above the population returns 1 and a sample size of 0 returns 1, where the documented impossible case is `Infinity` (repair: refuse impossible counts); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers); `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:347` hands the work to `fitRecoveryResectionConsensus`. A search of its chain (27 files and 2098 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:347` hands the work to `fitRecoveryResectionConsensus`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-pose-estimation/fitRecoveryResectionConsensus.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.fitResectionDesign

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:378` hands the work to `fitRecoveryResectionDesign`. Unproven. Some files of the chain cite works, but the origin of numbers such as `9` at `src/internal/camera-pose-estimation/solveRecoveryPointPose.ts:86`, `9` at `src/internal/camera-pose-estimation/solveRecoveryPointPose.ts:108`, `9` at `src/internal/camera-pose-estimation/solveRecoveryPointPose.ts:136`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:19` was not traced to them across 16 files and 1203 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:378` hands the work to `fitRecoveryResectionDesign`. Its chain reaches parts that accept broken input: `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:378` hands the work to `fitRecoveryResectionDesign`. A search of its chain (16 files and 1203 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:378` hands the work to `fitRecoveryResectionDesign`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-pose-estimation/fitRecoveryResectionDesign.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.refineResection

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:402` hands the work to `refineRecoveryResection`. Unproven. Some files of the chain cite works, but the origin of numbers such as `6` at `src/internal/camera-pose-estimation/refineRecoveryResection.ts:123`, `6` at `src/internal/camera-calibration/stepRecoveryMapPose.ts:10`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:19`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:20` was not traced to them across 16 files and 815 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:402` hands the work to `refineRecoveryResection`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates); `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:402` hands the work to `refineRecoveryResection`. A search of its chain (16 files and 815 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:402` hands the work to `refineRecoveryResection`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-pose-estimation/refineRecoveryResection.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.refineCameraPose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:429` hands the work to `refineRecoveryCameraPose`. Unproven. Some files of the chain cite works, but the origin of numbers such as `5` at `src/internal/camera-pose-estimation/refineRecoveryCameraPose.ts:144`, `5` at `src/internal/camera-calibration/stepRecoveryRelativePose.ts:16`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:19`, `180` at `src/internal/camera-calibration/rotateRecoveryCameraFrame.ts:20` was not traced to them across 21 files and 1162 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:429` hands the work to `refineRecoveryCameraPose`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation); `src/internal/image-calibration/measureRecoveryEpipolarErrors.ts:44`: a `NaN` matrix or pixel returns `NaN` residuals instead of `null`, and the matrix length is not checked (repair: return `null` for any non-finite term); `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:429` hands the work to `refineRecoveryCameraPose`. A search of its chain (21 files and 1162 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:429` hands the work to `refineRecoveryCameraPose`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-pose-estimation/refineRecoveryCameraPose.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.normalizeImagePoints

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:452` hands the work to `normalizeRecoveryImagePoints`. Unproven. The chain (3 files and 130 lines) cites a work, but whether the public declaration names the units, scale sources and limit results was not established. Repair: state them on the public member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:452` hands the work to `normalizeRecoveryImagePoints`. Empty populations, non-finite image points, coincident points, and unrepresentable centres, scales, or normalized coordinates are refused with typed admission findings by path (`src/internal/camera-calibration/normalizeRecoveryImagePoints.ts`), verified in `src/internal/camera-calibration/normalizeRecoveryImagePoints.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:452` hands the work to `normalizeRecoveryImagePoints`. A search of its chain (3 files and 130 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:452` hands the work to `normalizeRecoveryImagePoints`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/normalizeRecoveryImagePoints.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/geometry/AutoMovieRecoveryCameraGeometry.ts#AutoMovieRecoveryCameraGeometry.triangulateCameraPoint

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:465` hands the work to `triangulateRecoveryCameraPoint`. No file of its chain cites a work, yet it fixes numbers such as `16` at `src/internal/camera-calibration/triangulateRecoveryCameraPoint.ts:128`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:465` hands the work to `triangulateRecoveryCameraPoint`. Unproven. The chain (4 files and 252 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:465` hands the work to `triangulateRecoveryCameraPoint`. A search of its chain (4 files and 252 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/geometry/AutoMovieRecoveryCameraGeometry.ts:465` hands the work to `triangulateRecoveryCameraPoint`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-calibration/triangulateRecoveryCameraPoint.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
