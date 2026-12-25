# src/photo/runtime/PhotoDetector.ts#PhotoDetector.open

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/PhotoDetector.ts:25` hands the work to `openPhotoDetector`, `openPhotoWorker`, `PHOTO_MODEL_SET`, `photoRuntimeUrl`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1024` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:13`, `1024` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:13`, `140772` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:37`, `4194304` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:42` was not traced to them across 7 files and 421 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/PhotoDetector.ts:25` hands the work to `openPhotoDetector`, `openPhotoWorker`, `PHOTO_MODEL_SET`, `photoRuntimeUrl`. Unproven. The chain (7 files and 421 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/PhotoDetector.ts:25` hands the work to `openPhotoDetector`, `openPhotoWorker`, `PHOTO_MODEL_SET`, `photoRuntimeUrl`. A search of its chain (7 files and 421 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/PhotoDetector.ts:25` hands the work to `openPhotoDetector`, `openPhotoWorker`, `PHOTO_MODEL_SET`, `photoRuntimeUrl`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/photo-runtime/photo-detector/openPhotoDetector.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/runtime/PhotoDetector.ts#PhotoDetector.segment

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/PhotoDetector.ts:65` hands the work to `PHOTO_MODEL_SET`, `findPhotoSegmenter`, `runPhotoSegmentWorker`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1024` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:13`, `1024` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:13`, `140772` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:37`, `4194304` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:42` was not traced to them across 7 files and 285 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/PhotoDetector.ts:65` hands the work to `PHOTO_MODEL_SET`, `findPhotoSegmenter`, `runPhotoSegmentWorker`. Unproven. The chain (7 files and 285 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/PhotoDetector.ts:65` hands the work to `PHOTO_MODEL_SET`, `findPhotoSegmenter`, `runPhotoSegmentWorker`. A search of its chain (7 files and 285 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/PhotoDetector.ts:65` hands the work to `PHOTO_MODEL_SET`, `findPhotoSegmenter`, `runPhotoSegmentWorker`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/photo-runtime/photo-segment/runPhotoSegmentWorker.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/runtime/PhotoDetector.ts#PhotoDetector.hair

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/runtime/PhotoDetector.ts:92` hands the work to `PHOTO_MODEL_SET`, `selectPhotoHair`. Unproven. Some files of the chain cite works, but the origin of numbers such as `1024` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:13`, `1024` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:13`, `140772` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:37`, `4194304` at `src/internal/photo-runtime/photo-model/PHOTO_MODEL_SET.ts:42` was not traced to them across 2 files and 172 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/runtime/PhotoDetector.ts:92` hands the work to `PHOTO_MODEL_SET`, `selectPhotoHair`. Unproven. The chain (2 files and 172 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/runtime/PhotoDetector.ts:92` hands the work to `PHOTO_MODEL_SET`, `selectPhotoHair`. A search of its chain (2 files and 172 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/runtime/PhotoDetector.ts:92` hands the work to `PHOTO_MODEL_SET`, `selectPhotoHair`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false
