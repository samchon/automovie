# src/curves/AutoMovieRecoveryCurveConversion.ts#AutoMovieRecoveryCurveConversion.convertCurve

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryCurveConversion.ts:28` hands the work to `convertRecoveryCurve`. No file of its chain (1 files and 94 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryCurveConversion.ts:28` hands the work to `convertRecoveryCurve`. `src/internal/curve-conversion/convertRecoveryCurve.ts:36`: an `Infinity` phase width and non-finite controls are not checked (repair: refuse non-finite widths and controls).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryCurveConversion.ts:28` hands the work to `convertRecoveryCurve`. A search of its chain (1 files and 94 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryCurveConversion.ts:28` hands the work to `convertRecoveryCurve`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/curve-conversion/convertRecoveryCurve.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryCurveConversion.ts#AutoMovieRecoveryCurveConversion.convertBundle

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryCurveConversion.ts:64` hands the work to `convertRecoveryCurveBundle`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:112`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:114`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:147`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryCurveConversion.ts:64` hands the work to `convertRecoveryCurveBundle`. Its chain reaches parts that accept broken input: `src/internal/curve-conversion/convertRecoveryCurve.ts:36`: an `Infinity` phase width and non-finite controls are not checked (repair: refuse non-finite widths and controls). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryCurveConversion.ts:64` hands the work to `convertRecoveryCurveBundle`. A search of its chain (6 files and 492 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryCurveConversion.ts:64` hands the work to `convertRecoveryCurveBundle`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/curve-conversion/convertRecoveryCurveBundle.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/curves/AutoMovieRecoveryCurveConversion.ts#AutoMovieRecoveryCurveConversion.rebindRecoveryCurveAuthorities

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/curves/AutoMovieRecoveryCurveConversion.ts:80` hands the work to `rebindRecoveryCurveAuthorities`. No file of its chain cites a work, yet it fixes numbers such as `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:112`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:114`, `4` at `src/internal/curve-conversion/rebindRecoveryCurveAuthorities.ts:147`, `0.001` at `src/internal/units/METRES_PER_MILLIMETRE.ts:4`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/curves/AutoMovieRecoveryCurveConversion.ts:80` hands the work to `rebindRecoveryCurveAuthorities`. Unproven. The chain (4 files and 276 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/curves/AutoMovieRecoveryCurveConversion.ts:80` hands the work to `rebindRecoveryCurveAuthorities`. A search of its chain (4 files and 276 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/curves/AutoMovieRecoveryCurveConversion.ts:80` hands the work to `rebindRecoveryCurveAuthorities`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/curve-conversion/rebindRecoveryCurveAuthorities.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
