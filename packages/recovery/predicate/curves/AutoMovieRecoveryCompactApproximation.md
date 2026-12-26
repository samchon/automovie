# src/curves/AutoMovieRecoveryCompactApproximation.ts#AutoMovieRecoveryCompactApproximation.evaluate

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryCompactApproximation.ts:28` hands the work to `evaluateRecoveryCompactCurve`. No file of its chain (2 files and 56 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryCompactApproximation.ts:28` hands the work to `evaluateRecoveryCompactCurve`. `src/internal/conic-approximation/evaluateRecoveryConic.ts:1`: parameter and weights are not checked, so non-finite input returns non-finite coordinates (repair: refuse non-finite parameter and weights).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryCompactApproximation.ts:28` hands the work to `evaluateRecoveryCompactCurve`. A search of its chain (2 files and 56 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryCompactApproximation.ts:28` hands the work to `evaluateRecoveryCompactCurve`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryCompactApproximation.ts#AutoMovieRecoveryCompactApproximation.storedScalars

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryCompactApproximation.ts:40` hands the work to `countRecoveryCompactScalars`. No file of its chain (1 files and 25 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryCompactApproximation.ts:40` hands the work to `countRecoveryCompactScalars`. Unproven. The chain (1 files and 25 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryCompactApproximation.ts:40` hands the work to `countRecoveryCompactScalars`. A search of its chain (1 files and 25 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryCompactApproximation.ts:40` hands the work to `countRecoveryCompactScalars`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/compact-approximation/countRecoveryCompactScalars.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryCompactApproximation.ts#AutoMovieRecoveryCompactApproximation.approximate

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryCompactApproximation.ts:54` hands the work to `approximateRecoveryCompactCurve`. Unproven. Some files of the chain cite works, but the origin of numbers such as `11` at `src/internal/compact-approximation/approximateRecoveryCompactCurve.ts:97`, `4` at `src/internal/compact-approximation/approximateRecoveryCompactCurve.ts:152`, `5` at `src/internal/compact-approximation/approximateRecoveryCompactCurve.ts:152`, `4` at `src/internal/compact-approximation/approximateRecoveryCompactCurve.ts:256` was not traced to them across 20 files and 1988 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryCompactApproximation.ts:54` hands the work to `approximateRecoveryCompactCurve`. Its chain reaches parts that accept broken input: `src/internal/conic-approximation/validateRecoveryConicApproximation.ts:15,26`: `NaN` tolerance and domain bounds are accepted (repair: require finite positive values). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryCompactApproximation.ts:54` hands the work to `approximateRecoveryCompactCurve`. A search of its chain (20 files and 1988 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryCompactApproximation.ts:54` hands the work to `approximateRecoveryCompactCurve`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/compact-approximation/approximateRecoveryCompactCurve.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
