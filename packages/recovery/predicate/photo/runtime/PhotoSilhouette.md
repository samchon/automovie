# src/photo/runtime/PhotoSilhouette.ts#PhotoSilhouette.runs

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/PhotoSilhouette.ts:22` hands the work to `readPhotoSilhouetteRuns`. No file of its chain (3 files and 76 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/PhotoSilhouette.ts:22` hands the work to `readPhotoSilhouetteRuns`. `src/internal/photo-runtime/photo-silhouette/readPhotoSilhouetteRuns.ts:1`: a `NaN` row returns an empty list without a finding (repair: refuse a non-finite row).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/PhotoSilhouette.ts:22` hands the work to `readPhotoSilhouetteRuns`. A search of its chain (3 files and 76 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/PhotoSilhouette.ts:22` hands the work to `readPhotoSilhouetteRuns`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/photo-runtime/photo-silhouette/readPhotoSilhouetteRuns.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/runtime/PhotoSilhouette.ts#PhotoSilhouette.extent

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/PhotoSilhouette.ts:35` hands the work to `readPhotoSilhouetteExtent`. No file of its chain (3 files and 92 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/PhotoSilhouette.ts:35` hands the work to `readPhotoSilhouetteExtent`. `src/internal/photo-runtime/photo-silhouette/readPhotoSilhouetteExtent.ts:26`: `NaN` probabilities count as foreground (repair: refuse or skip non-finite probabilities).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/PhotoSilhouette.ts:35` hands the work to `readPhotoSilhouetteExtent`. A search of its chain (3 files and 92 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/PhotoSilhouette.ts:35` hands the work to `readPhotoSilhouetteExtent`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/photo-runtime/photo-silhouette/readPhotoSilhouetteExtent.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
