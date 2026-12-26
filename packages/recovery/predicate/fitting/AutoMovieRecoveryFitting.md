# src/fitting/AutoMovieRecoveryFitting.ts#AutoMovieRecoveryFitting.carveHull

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/fitting/AutoMovieRecoveryFitting.ts:37` hands the work to `carveRecoveryHull`. Unproven. Some files of the chain cite works, but the origin of numbers such as `64` at `src/internal/silhouette-hull/carveRecoveryHull.ts:64`, `21` at `src/internal/silhouette-hull/carveRecoveryHull.ts:65`, `100` at `src/internal/silhouette-hull/carveRecoveryHull.ts:73`, `12` at `src/internal/silhouette-hull/carveRecoveryHull.ts:81` was not traced to them across 11 files and 731 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/fitting/AutoMovieRecoveryFitting.ts:37` hands the work to `carveRecoveryHull`. Unproven. The chain (11 files and 731 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/fitting/AutoMovieRecoveryFitting.ts:37` hands the work to `carveRecoveryHull`. A search of its chain (11 files and 731 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/fitting/AutoMovieRecoveryFitting.ts:37` hands the work to `carveRecoveryHull`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/silhouette-hull/carveRecoveryHull.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/fitting/AutoMovieRecoveryFitting.ts#AutoMovieRecoveryFitting.fitImageLoft

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/fitting/AutoMovieRecoveryFitting.ts:52` hands the work to `fitRecoveryImageLoft`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/image-loft-fitting/fitRecoveryImageLoft.ts:204`, `4` at `src/internal/image-loft-fitting/fitRecoveryImageLoft.ts:334`, `64` at `src/internal/image-observations/selectRecoveryImageViews.ts:44`, `128` at `src/internal/image-observations/prepareRecoveryImageChart.ts:40` was not traced to them across 26 files and 1695 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/fitting/AutoMovieRecoveryFitting.ts:52` hands the work to `fitRecoveryImageLoft`. Its chain reaches parts that accept broken input: `src/internal/camera-calibration/createRecoveryImageDirectionSolver.ts:17,48`: `NaN` passes the guard and builds a solver with a `NaN` ratio (repair: refuse non-finite input). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/fitting/AutoMovieRecoveryFitting.ts:52` hands the work to `fitRecoveryImageLoft`. A search of its chain (26 files and 1695 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/fitting/AutoMovieRecoveryFitting.ts:52` hands the work to `fitRecoveryImageLoft`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-loft-fitting/fitRecoveryImageLoft.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/fitting/AutoMovieRecoveryFitting.ts#AutoMovieRecoveryFitting.fitSupportLoft

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/fitting/AutoMovieRecoveryFitting.ts:68` hands the work to `fitRecoveryImageSupportLoft`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/image-loft-fitting/fitRecoveryImageSupportLoft.ts:134`, `64` at `src/internal/image-observations/selectRecoveryImageViews.ts:44`, `128` at `src/internal/image-observations/prepareRecoveryImageChart.ts:40`, `64` at `src/internal/image-observations/prepareRecoveryImageChart.ts:50` was not traced to them across 26 files and 1585 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/fitting/AutoMovieRecoveryFitting.ts:68` hands the work to `fitRecoveryImageSupportLoft`. Unproven. The chain (26 files and 1585 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/fitting/AutoMovieRecoveryFitting.ts:68` hands the work to `fitRecoveryImageSupportLoft`. A search of its chain (26 files and 1585 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/fitting/AutoMovieRecoveryFitting.ts:68` hands the work to `fitRecoveryImageSupportLoft`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/image-loft-fitting/fitRecoveryImageSupportLoft.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
