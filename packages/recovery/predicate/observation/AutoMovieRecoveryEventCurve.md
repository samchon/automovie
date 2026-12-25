# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.controls

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:62` hands the work to `readRecoveryEventCurveControls`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/event-curves/readRecoveryEventCurveControls.ts:52`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:62` hands the work to `readRecoveryEventCurveControls`. `src/internal/event-curves/readRecoveryEventCurveControls.ts:31-37`: `NaN` piece start and end pass (repair: require finite ordered ends); `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:62` hands the work to `readRecoveryEventCurveControls`. A search of its chain (3 files and 113 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:62` hands the work to `readRecoveryEventCurveControls`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-curves/readRecoveryEventCurveControls.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.fullparentControls

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:73` hands the work to `readRecoveryFullParentControls`. No file of its chain (2 files and 49 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:73` hands the work to `readRecoveryFullParentControls`. `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:73` hands the work to `readRecoveryFullParentControls`. A search of its chain (2 files and 49 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:73` hands the work to `readRecoveryFullParentControls`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.same

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:83` hands the work to `sameRecoveryCurvePoint`. It is exact equality of three coefficients, with no tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:83` hands the work to `sameRecoveryCurvePoint`. It compares coefficients exactly, so a `NaN` coordinate is never reported equal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:83` hands the work to `sameRecoveryCurvePoint`. A search of its chain (1 files and 10 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:83` hands the work to `sameRecoveryCurvePoint`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.fromCurve

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:96` hands the work to `createRecoveryEventCurve`. No file of its chain (5 files and 202 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:96` hands the work to `createRecoveryEventCurve`. Its chain reaches parts that accept broken input: `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths); `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:96` hands the work to `createRecoveryEventCurve`. A search of its chain (5 files and 202 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:96` hands the work to `createRecoveryEventCurve`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-curves/createRecoveryEventCurve.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.knots

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:108` hands the work to `computeRecoveryEventCurveKnots`. No file of its chain (2 files and 78 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:108` hands the work to `computeRecoveryEventCurveKnots`. `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:108` hands the work to `computeRecoveryEventCurveKnots`. A search of its chain (2 files and 78 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:108` hands the work to `computeRecoveryEventCurveKnots`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-curves/computeRecoveryEventCurveKnots.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.endpointAuthority

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:118` hands the work to `readRecoveryEventEndpointAuthority`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/event-curves/readRecoveryEventCurveControls.ts:52`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:118` hands the work to `readRecoveryEventEndpointAuthority`. `src/internal/event-curves/readRecoveryEventCurveControls.ts:31-37`: `NaN` piece start and end pass (repair: require finite ordered ends); `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:118` hands the work to `readRecoveryEventEndpointAuthority`. A search of its chain (5 files and 162 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:118` hands the work to `readRecoveryEventEndpointAuthority`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-curves/readRecoveryEventEndpointAuthority.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.portion

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:130` hands the work to `restrictRecoveryEventCurve`. No file of its chain (3 files and 124 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:130` hands the work to `restrictRecoveryEventCurve`. `src/internal/event-curves/restrictRecoveryEventCurve.ts:15`: a `NaN` bound passes and yields a piece of `NaN` width (repair: require finite ordered bounds); `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:130` hands the work to `restrictRecoveryEventCurve`. A search of its chain (3 files and 124 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:130` hands the work to `restrictRecoveryEventCurve`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-curves/restrictRecoveryEventCurve.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.reverse

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:143` hands the work to `reverseRecoveryEventCurve`. No file of its chain (3 files and 115 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:143` hands the work to `reverseRecoveryEventCurve`. `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:143` hands the work to `reverseRecoveryEventCurve`. A search of its chain (3 files and 115 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:143` hands the work to `reverseRecoveryEventCurve`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-curves/reverseRecoveryEventCurve.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.piece

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:154` hands the work to `restrictRecoveryEventCurvePiece`. No file of its chain (4 files and 154 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:154` hands the work to `restrictRecoveryEventCurvePiece`. `src/internal/event-curves/restrictRecoveryEventCurve.ts:15`: a `NaN` bound passes and yields a piece of `NaN` width (repair: require finite ordered bounds); `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:154` hands the work to `restrictRecoveryEventCurvePiece`. A search of its chain (4 files and 154 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:154` hands the work to `restrictRecoveryEventCurvePiece`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.evaluate

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:167` hands the work to `evaluateRecoveryEventCurve`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/event-curves/readRecoveryEventCurveControls.ts:52`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:167` hands the work to `evaluateRecoveryEventCurve`. Its chain reaches parts that accept broken input: `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths); `src/internal/event-curves/readRecoveryEventCurveControls.ts:31-37`: `NaN` piece start and end pass (repair: require finite ordered ends); `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:167` hands the work to `evaluateRecoveryEventCurve`. A search of its chain (5 files and 210 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:167` hands the work to `evaluateRecoveryEventCurve`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-curves/evaluateRecoveryEventCurve.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.concatenate

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:179` hands the work to `concatenateRecoveryEventCurves`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/event-curves/readRecoveryEventCurveControls.ts:52`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:179` hands the work to `concatenateRecoveryEventCurves`. Its chain reaches parts that accept broken input: `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths); `src/internal/event-curves/readRecoveryEventCurveControls.ts:31-37`: `NaN` piece start and end pass (repair: require finite ordered ends); `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:179` hands the work to `concatenateRecoveryEventCurves`. A search of its chain (6 files and 222 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:179` hands the work to `concatenateRecoveryEventCurves`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-curves/concatenateRecoveryEventCurves.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.line

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:190` hands the work to `createRecoveryEventLine`. No file of its chain (6 files and 243 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:190` hands the work to `createRecoveryEventLine`. Its chain reaches parts that accept broken input: `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths); `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:190` hands the work to `createRecoveryEventLine`. A search of its chain (6 files and 243 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:190` hands the work to `createRecoveryEventLine`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-curves/createRecoveryEventLine.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/observation/AutoMovieRecoveryEventCurve.ts#AutoMovieRecoveryEventCurve.rotateAtKnot

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryEventCurve.ts:203` hands the work to `rotateRecoveryEventCurveAtKnot`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/event-curves/readRecoveryEventCurveControls.ts:52`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryEventCurve.ts:203` hands the work to `rotateRecoveryEventCurveAtKnot`. Its chain reaches parts that accept broken input: `src/internal/event-curves/computeRecoveryEventCurveKnots.ts:15,30,49`: `NaN` widths and knots are accepted (repair: require finite positive widths); `src/internal/event-curves/readRecoveryEventCurveControls.ts:31-37`: `NaN` piece start and end pass (repair: require finite ordered ends); `src/internal/event-curves/readRecoveryFullParentControls.ts:19`: a `NaN` phase width is accepted (repair: require a finite positive width). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryEventCurve.ts:203` hands the work to `rotateRecoveryEventCurveAtKnot`. A search of its chain (6 files and 218 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryEventCurve.ts:203` hands the work to `rotateRecoveryEventCurveAtKnot`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/event-curves/rotateRecoveryEventCurveAtKnot.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
