# src/photo/observe.ts#observe

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/observe.ts:16` hands the work to `observePhotoImages`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1024` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:13`, `1024` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:13`, `140772` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:37`, `4194304` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:42` was not traced to them across 21 files and 1051 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/observe.ts:16` hands the work to `observePhotoImages`. Unproven. The chain (21 files and 1051 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/observe.ts:16` hands the work to `observePhotoImages`. It delegates to `src/internal/human-photo/` and produces Human parameters, while its public name states no subject and no declaration replaces it. Repair: move it under a Human name or take the subject declaration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/observe.ts:16` hands the work to `observePhotoImages`. `recover.test.ts` calls it once, for a successful refit. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
