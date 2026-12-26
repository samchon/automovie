# src/photo/fit/fitPhotoFace.ts#fitPhotoFace

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/fit/fitPhotoFace.ts:33` hands the work to `measurePhotoPart`, `readPhotoField`, `writePhotoField`, `MEDIAPIPE_FACE_SITES`, `predictFaceFit`, `HUMAN_PHOTO_FACE`. Unproven. Some files of the chain cite works, but the origin of numbers such as `4` at `src/internal/photo-part/estimatePhotoPartPose.ts:36`, `180` at `src/internal/photo-part/estimatePhotoPartPose.ts:100`, `180` at `src/internal/photo-part/projectPhotoPartSpan.ts:22`, `0.46317` at `src/internal/photo-part/HUMAN_PHOTO_FACE_PART.ts:37` was not traced to them across 15 files and 948 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/fit/fitPhotoFace.ts:33` hands the work to `measurePhotoPart`, `readPhotoField`, `writePhotoField`, `MEDIAPIPE_FACE_SITES`, `predictFaceFit`, `HUMAN_PHOTO_FACE`. Unproven. The chain (15 files and 948 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/fit/fitPhotoFace.ts:33` hands the work to `measurePhotoPart`, `readPhotoField`, `writePhotoField`, `MEDIAPIPE_FACE_SITES`, `predictFaceFit`, `HUMAN_PHOTO_FACE`. A search of its chain (15 files and 948 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`fitPhotoFace.test.ts` varies roll, small turns, scale, detectors and missing landmarks and asserts kept baselines. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true
