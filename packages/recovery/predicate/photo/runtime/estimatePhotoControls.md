# src/photo/runtime/estimatePhotoControls.ts#estimatePhotoControls

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/estimatePhotoControls.ts:22` hands the work to `loadPhotoFit`, `selectPhotoErrors`. Unproven. Some files of the chain cite works, but the origin of numbers such as `5773` at `src/internal/photo-runtime/photo-fit/BODY_FIT_PIN.ts:6`, `16` at `src/internal/photo-runtime/photo-model/verifyPhotoModelFile.ts:19` was not traced to them across 18 files and 630 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/estimatePhotoControls.ts:22` hands the work to `loadPhotoFit`, `selectPhotoErrors`. Unproven. The chain (18 files and 630 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/estimatePhotoControls.ts:22` hands the work to `loadPhotoFit`, `selectPhotoErrors`. A search of its chain (18 files and 630 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol. The one exception, the model download, reads the clock only to honor a server's `Retry-After` delay, which changes no result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/estimatePhotoControls.ts:22` hands the work to `loadPhotoFit`, `selectPhotoErrors`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
