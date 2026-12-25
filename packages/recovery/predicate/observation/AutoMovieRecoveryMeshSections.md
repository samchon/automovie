# src/observation/AutoMovieRecoveryMeshSections.ts#AutoMovieRecoveryMeshSections.extract

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/observation/AutoMovieRecoveryMeshSections.ts:27` hands the work to `extractRecoveryMeshSections`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/mesh-measurement/createRecoveryPlaneFrame.ts:46`, `8` at `src/internal/mesh-measurement/settleRecoveryHeights.ts:21`, `1e-8` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:16`, `10` at `src/internal/operation-settings/RECOVERY_SETTINGS.ts:33` was not traced to them across 39 files and 4047 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/observation/AutoMovieRecoveryMeshSections.ts:27` hands the work to `extractRecoveryMeshSections`. Its chain reaches parts that accept broken input: `src/internal/chart-topology/prepareRecoveryMeshIncidence.ts:58-65`: an out-of-range triangle index silently yields `NaN` edge keys (repair: refuse addresses outside the vertex range); `src/internal/scalar-intervals/createRecoveryScalarIndex.ts:15,44`: `NaN` heights are accepted and their faces are silently dropped, and `NaN` slab bounds pass (repair: refuse non-finite heights and bounds). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/observation/AutoMovieRecoveryMeshSections.ts:27` hands the work to `extractRecoveryMeshSections`. A search of its chain (39 files and 4047 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/observation/AutoMovieRecoveryMeshSections.ts:27` hands the work to `extractRecoveryMeshSections`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/section-connectivity/extractRecoveryMeshSections.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
