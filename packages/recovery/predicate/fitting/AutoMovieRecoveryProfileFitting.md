# src/fitting/AutoMovieRecoveryProfileFitting.ts#AutoMovieRecoveryProfileFitting.fitImageProfiles

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/fitting/AutoMovieRecoveryProfileFitting.ts:32` hands the work to `fitRecoveryImageProfiles`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1000` at `src/internal/units/MILLIMETRES_PER_METRE.ts:5`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35` was not traced to them across 11 files and 594 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/fitting/AutoMovieRecoveryProfileFitting.ts:32` hands the work to `fitRecoveryImageProfiles`. Unproven. The chain (11 files and 594 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/fitting/AutoMovieRecoveryProfileFitting.ts:32` hands the work to `fitRecoveryImageProfiles`. A search of its chain (11 files and 594 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/fitting/AutoMovieRecoveryProfileFitting.ts:32` hands the work to `fitRecoveryImageProfiles`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/profile-fitting/fitRecoveryImageProfiles.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/fitting/AutoMovieRecoveryProfileFitting.ts#AutoMovieRecoveryProfileFitting.fitScalarProfiles

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/fitting/AutoMovieRecoveryProfileFitting.ts:48` hands the work to `fitRecoveryScalarProfiles`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35`, `180` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:36` was not traced to them across 9 files and 500 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/fitting/AutoMovieRecoveryProfileFitting.ts:48` hands the work to `fitRecoveryScalarProfiles`. Unproven. The chain (9 files and 500 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/fitting/AutoMovieRecoveryProfileFitting.ts:48` hands the work to `fitRecoveryScalarProfiles`. A search of its chain (9 files and 500 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/fitting/AutoMovieRecoveryProfileFitting.ts:48` hands the work to `fitRecoveryScalarProfiles`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/profile-fitting/fitRecoveryScalarProfiles.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/fitting/AutoMovieRecoveryProfileFitting.ts#AutoMovieRecoveryProfileFitting.selectScalarIntervals

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/fitting/AutoMovieRecoveryProfileFitting.ts:65` hands the work to `selectRecoveryScalarIntervals`. No file of its chain (4 files and 145 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/fitting/AutoMovieRecoveryProfileFitting.ts:65` hands the work to `selectRecoveryScalarIntervals`. `src/internal/profile-fitting/settleRecoveryScalarIntervals.ts:31,52`: `NaN` levels are accepted and a `NaN` window is reported as having no width (repair: refuse non-finite levels).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/fitting/AutoMovieRecoveryProfileFitting.ts:65` hands the work to `selectRecoveryScalarIntervals`. A search of its chain (4 files and 145 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/fitting/AutoMovieRecoveryProfileFitting.ts:65` hands the work to `selectRecoveryScalarIntervals`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/profile-fitting/selectRecoveryScalarIntervals.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
