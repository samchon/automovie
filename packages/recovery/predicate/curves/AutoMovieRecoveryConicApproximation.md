# src/curves/AutoMovieRecoveryConicApproximation.ts#AutoMovieRecoveryConicApproximation.fromSection

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryConicApproximation.ts:78` hands the work to `prepareRecoveryPlanarSection`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/conic-approximation/prepareRecoveryPlanarSection.ts:119`, `128` at `src/internal/conic-approximation/prepareRecoveryPlanarSection.ts:186`, `6` at `src/internal/conic-approximation/findRecoveryCubicCriticalParameters.ts:61`, `12` at `src/internal/conic-approximation/findRecoveryCubicCriticalParameters.ts:62` was not traced to them across 6 files and 567 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryConicApproximation.ts:78` hands the work to `prepareRecoveryPlanarSection`. It refuses a handle outside the plane tolerance, an open seam, an unrepresentable phase derivative and a bad frame by path, as `prepareRecoveryPlanarSection.test.ts` asserts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryConicApproximation.ts:78` hands the work to `prepareRecoveryPlanarSection`. A search of its chain (6 files and 567 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`prepareRecoveryPlanarSection.test.ts` calls it on arches, cubics, measured polylines and tetrahedron sections in two frames, with exact expected values and refusals. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/curves/AutoMovieRecoveryConicApproximation.ts#AutoMovieRecoveryConicApproximation.cubicCriticalParameters

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryConicApproximation.ts:98` hands the work to `findRecoveryCubicCriticalParameters`. No file of its chain cites a work, yet it fixes numbers such as `6` at `src/internal/conic-approximation/findRecoveryCubicCriticalParameters.ts:61`, `12` at `src/internal/conic-approximation/findRecoveryCubicCriticalParameters.ts:62`, `4` at `src/internal/conic-approximation/findRecoveryCubicCriticalParameters.ts:77`, `9` at `src/internal/conic-approximation/findRecoveryCubicCriticalParameters.ts:77`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryConicApproximation.ts:98` hands the work to `findRecoveryCubicCriticalParameters`. Unproven. The chain (1 files and 138 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryConicApproximation.ts:98` hands the work to `findRecoveryCubicCriticalParameters`. A search of its chain (1 files and 138 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryConicApproximation.ts:98` hands the work to `findRecoveryCubicCriticalParameters`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/conic-approximation/findRecoveryCubicCriticalParameters.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryConicApproximation.ts#AutoMovieRecoveryConicApproximation.evaluate

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryConicApproximation.ts:109` hands the work to `evaluateRecoveryConic`. It evaluates the rational quadratic Bezier form that its conic arc declares; it has no constant or limit of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryConicApproximation.ts:109` hands the work to `evaluateRecoveryConic`. `src/internal/conic-approximation/evaluateRecoveryConic.ts:1`: parameter and weights are not checked, so non-finite input returns non-finite coordinates (repair: refuse non-finite parameter and weights).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryConicApproximation.ts:109` hands the work to `evaluateRecoveryConic`. A search of its chain (1 files and 30 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryConicApproximation.ts:109` hands the work to `evaluateRecoveryConic`. `prepareRecoveryPlanarSection.test.ts` calls it for successful results only and asserts no refusal of this member. Only its internal part has a test (`src/internal/conic-approximation/evaluateRecoveryConic.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryConicApproximation.ts#AutoMovieRecoveryConicApproximation.distance

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryConicApproximation.ts:120` hands the work to `measureRecoveryConicDistance`. It measures a conic residual with no constant or limit of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryConicApproximation.ts:120` hands the work to `measureRecoveryConicDistance`. Unproven. The chain (1 files and 13 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryConicApproximation.ts:120` hands the work to `measureRecoveryConicDistance`. A search of its chain (1 files and 13 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryConicApproximation.ts:120` hands the work to `measureRecoveryConicDistance`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryConicApproximation.ts#AutoMovieRecoveryConicApproximation.cross

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryConicApproximation.ts:131` hands the work to `crossRecoveryConicDirections`. It is the planar cross product of the two directions, with no constant, scale or limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryConicApproximation.ts:131` hands the work to `crossRecoveryConicDirections`. Unproven. The chain (1 files and 10 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryConicApproximation.ts:131` hands the work to `crossRecoveryConicDirections`. A search of its chain (1 files and 10 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryConicApproximation.ts:131` hands the work to `crossRecoveryConicDirections`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryConicApproximation.ts#AutoMovieRecoveryConicApproximation.validate

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryConicApproximation.ts:145` hands the work to `validateRecoveryConicApproximation`. No file of its chain cites a work, yet it fixes numbers such as `52` at `src/internal/conic-approximation/validateRecoveryConicApproximation.ts:32`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryConicApproximation.ts:145` hands the work to `validateRecoveryConicApproximation`. `src/internal/conic-approximation/validateRecoveryConicApproximation.ts:15,26`: `NaN` tolerance and domain bounds are accepted (repair: require finite positive values).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryConicApproximation.ts:145` hands the work to `validateRecoveryConicApproximation`. A search of its chain (1 files and 39 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryConicApproximation.ts:145` hands the work to `validateRecoveryConicApproximation`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/conic-approximation/validateRecoveryConicApproximation.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryConicApproximation.ts#AutoMovieRecoveryConicApproximation.approximateAhn

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryConicApproximation.ts:161` hands the work to `approximateRecoveryConicsAhn`. Unproven. Some files of the chain cite works, but the origin of numbers such as `32` at `src/internal/conic-approximation/approximateRecoveryConicsAhn.ts:150`, `32` at `src/internal/conic-approximation/approximateRecoveryConicsAhn.ts:151`, `4` at `src/internal/conic-approximation/approximateRecoveryConicsAhn.ts:153`, `32` at `src/internal/conic-approximation/approximateRecoveryConicsAhn.ts:155` was not traced to them across 12 files and 857 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryConicApproximation.ts:161` hands the work to `approximateRecoveryConicsAhn`. Its chain reaches parts that accept broken input: `src/internal/conic-approximation/validateRecoveryConicApproximation.ts:15,26`: `NaN` tolerance and domain bounds are accepted (repair: require finite positive values). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryConicApproximation.ts:161` hands the work to `approximateRecoveryConicsAhn`. A search of its chain (12 files and 857 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryConicApproximation.ts:161` hands the work to `approximateRecoveryConicsAhn`. `prepareRecoveryPlanarSection.test.ts` calls it for successful results only and asserts no refusal of this member. Only its internal part has a test (`src/internal/conic-approximation/approximateRecoveryConicsAhn.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryConicApproximation.ts#AutoMovieRecoveryConicApproximation.approximateGhosh

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryConicApproximation.ts:177` hands the work to `approximateRecoveryConicsGhosh`. Unproven. Some files of the chain cite works, but the origin of numbers such as `128` at `src/internal/conic-approximation/approximateRecoveryConicsGhosh.ts:86`, `8` at `src/internal/conic-approximation/approximateRecoveryConicsGhosh.ts:142`, `8` at `src/internal/conic-approximation/approximateRecoveryConicsGhosh.ts:143`, `8` at `src/internal/conic-approximation/approximateRecoveryConicsGhosh.ts:145` was not traced to them across 14 files and 1226 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryConicApproximation.ts:177` hands the work to `approximateRecoveryConicsGhosh`. Its chain reaches parts that accept broken input: `src/internal/conic-approximation/balanceRecoveryGhoshApproximation.ts:104-222`: it ends as `undefined` from many places without saying why there is no weight (repair: return the reason with the missing value); `src/internal/conic-approximation/validateRecoveryConicApproximation.ts:15,26`: `NaN` tolerance and domain bounds are accepted (repair: require finite positive values). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryConicApproximation.ts:177` hands the work to `approximateRecoveryConicsGhosh`. A search of its chain (14 files and 1226 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryConicApproximation.ts:177` hands the work to `approximateRecoveryConicsGhosh`. `prepareRecoveryPlanarSection.test.ts` calls it for successful results only and asserts no refusal of this member. Only its internal part has a test (`src/internal/conic-approximation/approximateRecoveryConicsGhosh.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryConicApproximation.ts#AutoMovieRecoveryConicApproximation.balanceGhoshApproximation

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryConicApproximation.ts:190` hands the work to `balanceRecoveryGhoshApproximation`. Unproven. Some files of the chain cite works, but the origin of numbers such as `5` at `src/internal/conic-approximation/balanceRecoveryGhoshApproximation.ts:60`, `26` at `src/internal/conic-approximation/balanceRecoveryGhoshApproximation.ts:64`, `128` at `src/internal/conic-approximation/balanceRecoveryGhoshApproximation.ts:67`, `32` at `src/internal/conic-approximation/balanceRecoveryGhoshApproximation.ts:153` was not traced to them across 2 files and 339 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryConicApproximation.ts:190` hands the work to `balanceRecoveryGhoshApproximation`. `src/internal/conic-approximation/balanceRecoveryGhoshApproximation.ts:104-222`: it ends as `undefined` from many places without saying why there is no weight (repair: return the reason with the missing value).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryConicApproximation.ts:190` hands the work to `balanceRecoveryGhoshApproximation`. A search of its chain (2 files and 339 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryConicApproximation.ts:190` hands the work to `balanceRecoveryGhoshApproximation`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/conic-approximation/balanceRecoveryGhoshApproximation.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryConicApproximation.ts#AutoMovieRecoveryConicApproximation.displaceGhoshApproximation

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryConicApproximation.ts:213` hands the work to `displaceRecoveryGhoshApproximation`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/conic-approximation/displaceRecoveryGhoshApproximation.ts:33`, `128` at `src/internal/conic-approximation/displaceRecoveryGhoshApproximation.ts:56`, `4` at `src/internal/conic-approximation/displaceRecoveryGhoshApproximation.ts:67`, `4` at `src/internal/conic-approximation/displaceRecoveryGhoshApproximation.ts:68` was not traced to them across 1 files and 109 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryConicApproximation.ts:213` hands the work to `displaceRecoveryGhoshApproximation`. Unproven. The chain (1 files and 109 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryConicApproximation.ts:213` hands the work to `displaceRecoveryGhoshApproximation`. A search of its chain (1 files and 109 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryConicApproximation.ts:213` hands the work to `displaceRecoveryGhoshApproximation`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/conic-approximation/displaceRecoveryGhoshApproximation.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
