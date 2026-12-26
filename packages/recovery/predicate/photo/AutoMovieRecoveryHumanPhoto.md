# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.portraitEvidence

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:65` hands the work to `recordPhotoFit`. No file of its chain cites a work, yet it fixes numbers such as `16` at `src/internal/photo-part/checksumPhotoRecord.ts:11`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:65` hands the work to `recordPhotoFit`. It answers `null` for an edited or tampered record, as `fitPhotoFace.test.ts` asserts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:65` hands the work to `recordPhotoFit`. A search of its chain (8 files and 282 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`fitPhotoFace.test.ts` records, edits, resizes and tampers with portrait records and asserts each answer. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.compareSurface

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:98` hands the work to `comparePhotoMarks`, `readPhotoKnown`, `HUMAN_PHOTO_SUBJECT`. No file of its chain cites a work, yet it fixes numbers such as `8` at `src/internal/photo-measure/PHOTO_ROTATION_ERROR.ts:2`, `9` at `src/internal/photo-recovery/checkPhotoRotation.ts:4`, `8` at `src/internal/photo-recovery/checkPhotoRotation.ts:8`, `4` at `src/internal/photo-recovery/checkPhotoRotation.ts:14`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:98` hands the work to `comparePhotoMarks`, `readPhotoKnown`, `HUMAN_PHOTO_SUBJECT`. `compareSurface.test.ts` asserts a `null` value for broken indices and owner coordinates, so no partial outline is returned.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:98` hands the work to `comparePhotoMarks`, `readPhotoKnown`, `HUMAN_PHOTO_SUBJECT`. A search of its chain (21 files and 1563 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`compareSurface.test.ts` varies the mesh, scale source, cameras, owners and indices with known residuals and refusals. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.normalizeLandmarkWeights

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:165` hands the work to `normalizeRecoveryLandmarkWeights`. Unproven. The chain (1 files and 149 lines) cites a work, but whether the public declaration names the units, scale sources and limit results was not established. Repair: state them on the public member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:165` hands the work to `normalizeRecoveryLandmarkWeights`. `src/internal/human-photo/normalizeRecoveryLandmarkWeights.ts:83`: a non-positive or `NaN` score is zeroed with only a valid count, naming no rejected landmark (repair: name each rejected score).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:165` hands the work to `normalizeRecoveryLandmarkWeights`. A search of its chain (1 files and 149 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:165` hands the work to `normalizeRecoveryLandmarkWeights`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/human-photo/normalizeRecoveryLandmarkWeights.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.validateSharing

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:180` hands the work to `validateRecoveryPhotoSharing`. No file of its chain (3 files and 119 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:180` hands the work to `validateRecoveryPhotoSharing`. Its body refuses inconsistent sharing by a typed finding with the path of the value.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:180` hands the work to `validateRecoveryPhotoSharing`. A search of its chain (3 files and 119 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:180` hands the work to `validateRecoveryPhotoSharing`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/human-photo/validateRecoveryPhotoSharing.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.prepareShapeMetric

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:194` hands the work to `prepareRecoveryShapeMetric`. Unproven. The chain (1 files and 58 lines) cites a work, but whether the public declaration names the units, scale sources and limit results was not established. Repair: state them on the public member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:194` hands the work to `prepareRecoveryShapeMetric`. Unproven. The chain (1 files and 58 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:194` hands the work to `prepareRecoveryShapeMetric`. A search of its chain (1 files and 58 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:194` hands the work to `prepareRecoveryShapeMetric`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/human-photo/prepareRecoveryShapeMetric.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.composeRootPose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:209` declares it. It composes a rigid transform about the bind pivot through `AutoMovieGeometryRigidTransform.composeRootPivot`, in the caller's length unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:209` declares it. Unproven. The chain (no further implementation file) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:209` declares it. A search of its chain (no further implementation file) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:209` declares it. `composeRootPose.test.ts` checks one pose with no refusal. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.project

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:229` hands the work to `projectHumanPhoto`. Unproven. Some files of the chain cite works, but the origin of numbers such as `255` at `src/internal/human-photo/projectHumanPhoto.ts:106`, `255` at `src/internal/human-photo/projectHumanPhoto.ts:116`, `9` at `src/internal/photo-recovery/checkPhotoRotation.ts:4`, `8` at `src/internal/photo-recovery/checkPhotoRotation.ts:8` was not traced to them across 12 files and 702 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:229` hands the work to `projectHumanPhoto`. Observed pixels, detector confidences, camera translations, candidate camera-frame positions, projected pixels, and camera uncertainty are checked positively for finite domain bounds (`src/internal/human-photo/projectHumanPhoto.ts`, `src/internal/photo-recovery/preparePhotoChart.ts`); invalid or non-finite inputs produce typed refusal findings instead of `NaN` errors, verified through `AutoMovieRecoveryHumanPhoto.project` in `src/internal/human-photo/projectHumanPhoto.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:229` hands the work to `projectHumanPhoto`. A search of its chain (12 files and 702 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`project.test.ts` varies site depth, visibility and masks with known pixels and IoU, and asserts refusals (one camera and pose). CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.measure

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:261` hands the work to `measureRecoveryHumanPhoto`. No file of its chain cites a work, yet it fixes numbers such as `9` at `src/internal/photo-recovery/checkPhotoRotation.ts:4`, `8` at `src/internal/photo-recovery/checkPhotoRotation.ts:8`, `4` at `src/internal/photo-recovery/checkPhotoRotation.ts:14`, `6` at `src/internal/photo-recovery/checkPhotoRotation.ts:17`. Repair: name the published method and give each constant its origin, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:261` hands the work to `measureRecoveryHumanPhoto`. Unresolved photos, levels, contradictions and unrepresentable scales are named, as `measureRecoveryHumanPhoto.test.ts` asserts through this function.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:261` hands the work to `measureRecoveryHumanPhoto`. A search of its chain (21 files and 1469 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`measureRecoveryHumanPhoto.test.ts` varies scales, stature, views, marred marks and unrepresentable values with known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.parameters

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:349` hands the work to `assemblePhotoParameters`. No file of its chain (1 files and 20 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:349` hands the work to `assemblePhotoParameters`. Unproven. The chain (1 files and 20 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:349` hands the work to `assemblePhotoParameters`. A search of its chain (1 files and 20 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:349` hands the work to `assemblePhotoParameters`. `fit.regeneration.test.ts` checks regeneration and aliasing, and no refusal. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.resolve

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:362` hands the work to `resolvePhotoParameters`. No file of its chain (3 files and 126 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:362` hands the work to `resolvePhotoParameters`. Unproven. The chain (3 files and 126 lines) was not audited path by path for `NaN`, infinity and unrepresentable results; comparison guards such as `x <= 0` elsewhere in this package let `NaN` pass. Repair: require finite input positively and assert each refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:362` hands the work to `resolvePhotoParameters`. A search of its chain (3 files and 126 lines) found no top-level binding that a call changes, no clock and no random source; its name states its subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:362` hands the work to `resolvePhotoParameters`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/human-photo/resolvePhotoParameters.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IVisibleSite.pixel

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:115`: The pixel's frame and origin are not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:115` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:115`: a data member of `IVisibleSite`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:15` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IVisibleSite.confidence

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:117`: Its doc comment says: "Detector score in [0,1], or null when absent. Never an error bound."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:117` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:117`: a data member of `IVisibleSite`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:15` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectionView.width

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:122`: The image size carries no unit or frame. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:122` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:122`: a data member of `IProjectionView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:8` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectionView.height

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:123`: The image size carries no unit or frame. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:123` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:123`: a data member of `IProjectionView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:8` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectionView.camera

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:124`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:124` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:124`: a data member of `IProjectionView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:10` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectionView.pose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:126`: Its doc comment says: "R X + t, in the same length unit as the posed sites."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:126` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:126`: a data member of `IProjectionView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:9` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectionView.visible

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:128`: Its doc comment says: "Include only correspondences confirmed visible in the observation."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:128` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:128`: a data member of `IProjectionView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:14` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectionView.mask

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:130`: Its doc comment says: "Row-major background 0, foreground 1 and excluded pixels 255."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:130` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:130`: a data member of `IProjectionView`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:48` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectionCandidate.visible

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:136`: The unit and frame of the three-dimensional sites are not stated here. Its doc comment says: "A confirmed site that is not here or lies behind the camera is named and not scored." Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:136` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:136`: a data member of `IProjectionCandidate`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:14` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectionCandidate.mask

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:138`: Its doc comment says: "Binary silhouette rendered with the same pose, chart and crop."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:138` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:138`: a data member of `IProjectionCandidate`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:48` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectedSite.pixel

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:142`: The pixel has no doc comment stating its frame. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:142` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:142`: a data member of `IProjectedSite`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:24` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectedSite.errorPx

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:143`: Which error it is, between which points, is not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:143` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:143`: a data member of `IProjectedSite`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:36` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjectedSite.confidence

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:144`: Nothing says whether it repeats the observed score or what its range is. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:144` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:144`: a data member of `IProjectedSite`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:26` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjection.sites

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:149`: Nothing says which sites are kept. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:149` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:149`: a data member of `IProjection`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:24` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjection.rmsPx

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:151`: Its doc comment says: "Null when no visible points were supplied." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:151` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:151`: a data member of `IProjection`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:27` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjection.validPixels

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:152`: What makes a pixel valid is not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:152` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:152`: a data member of `IProjection`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:55` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjection.intersection

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:153`: The counted pixel set is not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:153` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:153`: a data member of `IProjection`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:56` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjection.union

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:154`: The counted pixel set is not stated. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:154` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:154`: a data member of `IProjection`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:57` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProjection.iou

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:156`: Its doc comment says: "Null without a foreground union on valid pixels."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:156` belongs to `project`. `src/internal/human-photo/projectHumanPhoto.ts:39-95` guards by comparisons that `NaN` passes, so a `NaN` pixel, score or point can return success with `NaN` errors. Repair: require finite values and assert the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:156`: a data member of `IProjection`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/project.test.ts:28` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IBaseline.head

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:272`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:272`: unproven. No check was traced that refuses a broken or non-finite `head`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:272`: a data member of `IBaseline`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit.regeneration.test.ts:27` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IBaseline.sex

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:274`: Its doc comment says: "Optional author choice of the body survey group."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:274`: unproven. No check was traced that refuses a broken or non-finite `sex`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:274`: a data member of `IBaseline`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit.regeneration.test.ts:69` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IBaseline.extremities

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:276`: Its doc comment says: "Optional distal hand and foot dimensions that body photos do not determine."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:276`: unproven. No check was traced that refuses a broken or non-finite `extremities`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:276`: a data member of `IBaseline`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit.regeneration.test.ts:78` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProposal.baseline

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:281`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:281`: unproven. No check was traced that refuses a broken or non-finite `baseline`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:281`: a data member of `IProposal`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit.regeneration.test.ts:29` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProposal.measurement

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:282`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:282`: unproven. No check was traced that refuses a broken or non-finite `measurement`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:282`: a data member of `IProposal`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit.regeneration.test.ts:34` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IProposal.appearance

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:283`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:283`: unproven. No check was traced that refuses a broken or non-finite `appearance`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:283`: a data member of `IProposal`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:283`: the public tests of this type (`src/photo/fit.regeneration.test.ts`) never name `appearance`. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IResolution.prior

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:288`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:288`: unproven. No check was traced that refuses a broken or non-finite `prior`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:288`: a data member of `IResolution`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:288`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IAdmission.parameters

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:293`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:293`: unproven. No check was traced that refuses a broken or non-finite `parameters`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:293`: a data member of `IAdmission`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/fitPhotoFace.test.ts:149` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IAdmission.identity

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:295`: Its doc comment says: "Versioned author document without inferred measurements."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:295`: unproven. No check was traced that refuses a broken or non-finite `identity`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:295`: a data member of `IAdmission`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The public behavior that carries this member is tested: `src/photo/fit/fitPhotoFace.test.ts:149` names it, within tests that vary inputs and check known answers. CI `0c3c9c9833` `unit (rest)` (job `160235514070`, passed).

- satisfied: true

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IPreview.author

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:301`: Its doc comment says: "Original author fields before any survey predictions."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:301`: unproven. No check was traced that refuses a broken or non-finite `author`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:301`: a data member of `IPreview`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:301`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IPreview.parameters

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:303`: Its doc comment says: "Neutral parameters including any accepted survey predictions and assumed measures."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:303`: unproven. No check was traced that refuses a broken or non-finite `parameters`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:303`: a data member of `IPreview`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:303`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IPreview.measures

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:304`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:304`: unproven. No check was traced that refuses a broken or non-finite `measures`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:304`: a data member of `IPreview`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:304`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IPreview.estimate

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:305`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:305`: unproven. No check was traced that refuses a broken or non-finite `estimate`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:305`: a data member of `IPreview`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:305`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IPreview.assumed

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:307`: Its doc comment says: "Present where no photo and no known height gave the scale."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:307`: unproven. No check was traced that refuses a broken or non-finite `assumed`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:307`: a data member of `IPreview`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:307`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IAssumedHeight.stature

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:318`: Its doc comment says: "The height in millimetres. It is an estimate. Supply the known height instead where there is one."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:318`: unproven. No check was traced that refuses a broken or non-finite `stature`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:318`: a data member of `IAssumedHeight`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:318`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IAssumedHeight.fields

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:321`: Its doc comment says: "Measures that the photos show as fractions of the height, taken at this one."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:321`: unproven. No check was traced that refuses a broken or non-finite `fields`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:321`: a data member of `IAssumedHeight`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:321`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IHuman.AutoMovieHumanParameters

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:326`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:326`: unproven. No check was traced that refuses a broken or non-finite `AutoMovieHumanParameters`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:326`: a data member of `IHuman`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:326`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryHumanPhoto.ts#AutoMovieRecoveryHumanPhoto.IHuman.AutoMovieHumanBodyAnatomy

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryHumanPhoto.ts:340`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryHumanPhoto.ts:340`: unproven. No check was traced that refuses a broken or non-finite `AutoMovieHumanBodyAnatomy`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryHumanPhoto.ts:340`: a data member of `IHuman`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryHumanPhoto.ts:340`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
