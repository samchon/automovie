# src/compilation/AutoMovieRecoveryCompilation.ts#AutoMovieRecoveryCompilation.compileImageLoft

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/compilation/AutoMovieRecoveryCompilation.ts:33` hands the work to `compileRecoveryImageLoft`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/loft-compilation/compileRecoveryImageLoft.ts:107`, `4` at `src/internal/loft-compilation/compileRecoveryImageLoft.ts:117`, `8` at `src/internal/loft-compilation/compileRecoveryImageLoft.ts:117`, `4` at `src/internal/loft-compilation/compileRecoveryImageLoft.ts:119` was not traced to them across 13 files and 713 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/compilation/AutoMovieRecoveryCompilation.ts:33` hands the work to `compileRecoveryImageLoft`. Unproven. The chain (13 files and 713 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/compilation/AutoMovieRecoveryCompilation.ts:33` hands the work to `compileRecoveryImageLoft`. A search of its chain (13 files and 713 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/compilation/AutoMovieRecoveryCompilation.ts:33` hands the work to `compileRecoveryImageLoft`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/loft-compilation/compileRecoveryImageLoft.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/compilation/AutoMovieRecoveryCompilation.ts#AutoMovieRecoveryCompilation.compileSupportLoft

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/compilation/AutoMovieRecoveryCompilation.ts:49` hands the work to `compileRecoverySupportLoft`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33`, `0.001` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:35`, `180` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:36` was not traced to them across 12 files and 649 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/compilation/AutoMovieRecoveryCompilation.ts:49` hands the work to `compileRecoverySupportLoft`. Unproven. The chain (12 files and 649 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/compilation/AutoMovieRecoveryCompilation.ts:49` hands the work to `compileRecoverySupportLoft`. A search of its chain (12 files and 649 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/compilation/AutoMovieRecoveryCompilation.ts:49` hands the work to `compileRecoverySupportLoft`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/loft-compilation/compileRecoverySupportLoft.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
