# src/fitting/AutoMovieRecoveryBezierFit.ts#AutoMovieRecoveryBezierFit.fit

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/fitting/AutoMovieRecoveryBezierFit.ts:27` hands the work to `fitRecoveryBezierPolyline`. Unproven. Some files of the chain cite works, but the origin of numbers such as `64` at `src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts:362`, `64` at `src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts:452`, `0.75` at `src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts:543`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16` was not traced to them across 8 files and 1006 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/fitting/AutoMovieRecoveryBezierFit.ts:27` hands the work to `fitRecoveryBezierPolyline`. Unproven. The chain (8 files and 1006 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/fitting/AutoMovieRecoveryBezierFit.ts:27` hands the work to `fitRecoveryBezierPolyline`. A search of its chain (8 files and 1006 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/fitting/AutoMovieRecoveryBezierFit.ts:27` hands the work to `fitRecoveryBezierPolyline`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/polyline-fitting/fitRecoveryBezierPolyline.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
