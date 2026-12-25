# src/observation/AutoMovieRecoveryTrackLineage.ts#AutoMovieRecoveryTrackLineage.triangulateSceneTrack

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryTrackLineage.ts:41` hands the work to `triangulateRecoverySceneTrack`. Unproven. Some files of the chain cite works, but the origin of numbers such as `8` at `src/internal/camera-scene/evaluateRecoveryScenePoint.ts:35` was not traced to them across 8 files and 481 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryTrackLineage.ts:41` hands the work to `triangulateRecoverySceneTrack`. Its chain reaches parts that accept broken input: `src/internal/camera-scene/evaluateRecoveryScenePoint.ts:58-131`: a `NaN` projection never exceeds the running maximum, so `maximumReprojectionPx` is published as 0 (repair: refuse non-finite points and publish `null`); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryTrackLineage.ts:41` hands the work to `triangulateRecoverySceneTrack`. A search of its chain (8 files and 481 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryTrackLineage.ts:41` hands the work to `triangulateRecoverySceneTrack`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-tracks/triangulateRecoverySceneTrack.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryTrackLineage.ts#AutoMovieRecoveryTrackLineage.matchImageFeatures

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryTrackLineage.ts:65` hands the work to `matchRecoveryImageFeatures`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/camera-tracks/matchRecoveryImageFeatures.ts:78` was not traced to them across 5 files and 199 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryTrackLineage.ts:65` hands the work to `matchRecoveryImageFeatures`. Extractor mismatch, distance ratio outside `(0, 1]`, and non-integer/negative/non-finite `maxPairs` budgets return typed admission findings; pair budgets exceeded return typed undecided findings; and match admission checks the strict ratio inequality positively (`src/internal/camera-tracks/matchRecoveryImageFeatures.ts`), verified in `src/internal/camera-tracks/matchRecoveryImageFeatures.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryTrackLineage.ts:65` hands the work to `matchRecoveryImageFeatures`. A search of its chain (5 files and 199 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryTrackLineage.ts:65` hands the work to `matchRecoveryImageFeatures`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-tracks/matchRecoveryImageFeatures.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryTrackLineage.ts#AutoMovieRecoveryTrackLineage.initializeSceneSeed

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryTrackLineage.ts:85` hands the work to `initializeRecoverySceneSeed`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/camera-estimation/createRecoveryCameraEstimate.ts:309`, `5` at `src/internal/camera-estimation/createRecoveryCameraEstimate.ts:487`, `0.9` at `src/internal/image-calibration/scoreRecoveryCameraResiduals.ts:22`, `9` at `src/internal/camera-pose-estimation/fitRecoveryCameraTurn.ts:19` was not traced to them across 48 files and 4177 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryTrackLineage.ts:85` hands the work to `initializeRecoverySceneSeed`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/createRecoveryMapTangent.ts:8`: a `NaN` translation returns a `NaN` tangent (repair: refuse non-finite translation); `src/internal/image-calibration/measureRecoveryHomographyErrors.ts:30-39`: a `NaN` pixel returns `NaN` instead of `null` (repair: return `null` for any non-finite term); `src/internal/image-calibration/requiredRecoveryCameraTrials.ts:13-17`: an inlier count above the population returns 1 and a sample size of 0 returns 1, where the documented impossible case is `Infinity` (repair: refuse impossible counts); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryTrackLineage.ts:85` hands the work to `initializeRecoverySceneSeed`. A search of its chain (48 files and 4177 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryTrackLineage.ts:85` hands the work to `initializeRecoverySceneSeed`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/camera-tracks/initializeRecoverySceneSeed.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
