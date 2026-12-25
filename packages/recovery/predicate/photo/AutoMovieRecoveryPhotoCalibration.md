# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IPrepared.correct

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:117` hands the work to `locatePhotoCamera`, `preparePhotoCalibration`, `preparePhotoObservation`. Unproven. Some files of the chain cite works, but the origin of numbers such as `8` at `src/internal/photo-recovery/locatePhotoCamera.ts:206`, `1e-4` at `src/internal/photo-recovery/locatePhotoCamera.ts:352`, `4` at `src/internal/photo-recovery/locatePhotoCamera.ts:403`, `4` at `src/internal/photo-recovery/locatePhotoCamera.ts:404` was not traced to them across 60 files and 4974 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:117` hands the work to `locatePhotoCamera`, `preparePhotoCalibration`, `preparePhotoObservation`. `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates); `src/internal/camera-sparse-fit/solveRecoveryMapDesign.ts:20`: a `NaN` damping passes `damping < 0` (repair: require a finite nonnegative damping); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:117` hands the work to `locatePhotoCamera`, `preparePhotoCalibration`, `preparePhotoObservation`. `src/internal/photo-recovery/preparePhotoObservation.ts:6` names Human knowledge in the chain of a member whose name states no subject. Repair: pass the declaration in or name the subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:117` hands the work to `locatePhotoCamera`, `preparePhotoCalibration`, `preparePhotoObservation`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/photo-recovery/locatePhotoCamera.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IPrepared.mask

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:125` hands the work to `locatePhotoCamera`, `preparePhotoCalibration`, `preparePhotoObservation`. Unproven. Some files of the chain cite works, but the origin of numbers such as `8` at `src/internal/photo-recovery/locatePhotoCamera.ts:206`, `1e-4` at `src/internal/photo-recovery/locatePhotoCamera.ts:352`, `4` at `src/internal/photo-recovery/locatePhotoCamera.ts:403`, `4` at `src/internal/photo-recovery/locatePhotoCamera.ts:404` was not traced to them across 60 files and 4974 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:125` hands the work to `locatePhotoCamera`, `preparePhotoCalibration`, `preparePhotoObservation`. `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates); `src/internal/camera-sparse-fit/solveRecoveryMapDesign.ts:20`: a `NaN` damping passes `damping < 0` (repair: require a finite nonnegative damping); `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:125` hands the work to `locatePhotoCamera`, `preparePhotoCalibration`, `preparePhotoObservation`. `src/internal/photo-recovery/preparePhotoObservation.ts:6` names Human knowledge in the chain of a member whose name states no subject. Repair: pass the declaration in or name the subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:125` hands the work to `locatePhotoCamera`, `preparePhotoCalibration`, `preparePhotoObservation`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/photo-recovery/locatePhotoCamera.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.prepare

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:141` hands the work to `preparePhotoCalibration`. Unproven. Some files of the chain cite works, but the origin of numbers such as `0.01` at `src/internal/photo-recovery/preparePhotoCalibration.ts:17`, `128` at `src/internal/photo-recovery/preparePhotoCalibration.ts:18`, `255` at `src/internal/photo-recovery/preparePhotoCalibration.ts:101`, `255` at `src/internal/photo-recovery/preparePhotoCalibration.ts:115` was not traced to them across 45 files and 3044 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:141` hands the work to `preparePhotoCalibration`. Its chain reaches parts that accept broken input: `src/internal/image-calibration/sampleRecoveryCameraIndices.ts:15-24`: `NaN` seed, trial, size or population passes the identity guard, and a `NaN` population returns an empty sample (repair: require finite integers); `src/internal/camera-calibration/normalizeRecoveryImagePoints.ts:52-58`: a `NaN` pixel returns success with `NaN` normalized points (repair: refuse non-finite pixels by path); `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:141` hands the work to `preparePhotoCalibration`. A search of its chain (45 files and 3044 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:141` hands the work to `preparePhotoCalibration`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.locate

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:188` hands the work to `locatePhotoCamera`. Unproven. Some files of the chain cite works, but the origin of numbers such as `8` at `src/internal/photo-recovery/locatePhotoCamera.ts:206`, `1e-4` at `src/internal/photo-recovery/locatePhotoCamera.ts:352`, `4` at `src/internal/photo-recovery/locatePhotoCamera.ts:403`, `4` at `src/internal/photo-recovery/locatePhotoCamera.ts:404` was not traced to them across 37 files and 3008 lines. Repair: state beside each constant its source, unit and valid sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:188` hands the work to `locatePhotoCamera`. Its chain reaches parts that accept broken input: `src/internal/camera-sparse-fit/updateRecoveryRegularization.ts:26-75`: a `NaN` damping or actual decrease returns `supported: true` with a `NaN` damping (repair: refuse a non-finite damping and decrease); `src/internal/camera-calibration/projectRecoveryMapPoint.ts:41-50`: `NaN` coordinates return a `NaN` projection instead of `null` (repair: return `null` for non-finite coordinates); `src/internal/camera-sparse-fit/solveRecoveryMapDesign.ts:20`: a `NaN` damping passes `damping < 0` (repair: require a finite nonnegative damping). Whether an earlier check keeps such values out was not established. Repair those parts and assert the refusal through this member.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:188` hands the work to `locatePhotoCamera`. A search of its chain (37 files and 3008 lines) found no top-level binding that a call changes, no clock and no random source and no Human or detector-specific symbol.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:188` hands the work to `locatePhotoCamera`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Only its internal part has a test (`src/internal/photo-recovery/locatePhotoCamera.test.ts`), which does not exercise the public member. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.observe

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:208` hands the work to `preparePhotoObservation`. No file of its chain (2 files and 93 lines) cites a published work, so the method has no named source. Repair: name the method and its work in the public doc comment, with the units of its arguments and what a limit returns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:208` hands the work to `preparePhotoObservation`. `src/internal/photo-recovery/preparePhotoObservation.ts:53`: the pose is copied without validation (repair: check the rotation and translation).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:208` hands the work to `preparePhotoObservation`. `src/internal/photo-recovery/preparePhotoObservation.ts:6` names Human knowledge in the chain of a member whose name states no subject. Repair: pass the declaration in or name the subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:208` hands the work to `preparePhotoObservation`. No test that calls this public member was found to verify it on unrelated inputs with refusals. Repair: call the public member on unrelated inputs, scales, poses and axes with known answers, and assert its refusals.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IDistance.source

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:36`: Its doc comment says: "What was measured and how, such as a door frame, a wheelbase or a stature."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:36`: unproven. No check was traced that refuses a broken or non-finite `source`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:36`: a data member of `IDistance`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:36`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IDistance.between

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:38`: Its doc comment says: "The two sites it joins, in site units. They need not be visible."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:38`: unproven. No check was traced that refuses a broken or non-finite `between`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:38`: a data member of `IDistance`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:38`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IDistance.distanceM

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:39`: the member name carries its unit; it states no constant of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:39`: unproven. No check was traced that refuses a broken or non-finite `distanceM`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:39`: a data member of `IDistance`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:39`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IDistance.uncertaintyM

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:41`: Its doc comment says: "Absolute error bound in metres, or null if unknown." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:41`: unproven. No check was traced that refuses a broken or non-finite `uncertaintyM`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:41`: a data member of `IDistance`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:41`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IDistance.revision

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:43`: Its doc comment says: "Opaque local revision of the measurement, changed when edited."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:43`: unproven. No check was traced that refuses a broken or non-finite `revision`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:43`: a data member of `IDistance`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:43`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IScale.metresPerUnit

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:47`: the member name carries its unit; it states no constant of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:47`: unproven. No check was traced that refuses a broken or non-finite `metresPerUnit`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:47`: a data member of `IScale`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:47`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IScale.minimum

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:49`: Its doc comment says: "Least and greatest scale that every length with an error bound allows, or null without one."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:49`: unproven. No check was traced that refuses a broken or non-finite `minimum`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:49`: a data member of `IScale`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:49`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IScale.maximum

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:50`: this numeric member has no doc comment, so neither its unit nor its source is named. Repair: document both.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:50`: unproven. No check was traced that refuses a broken or non-finite `maximum`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:50`: a data member of `IScale`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:50`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IScale.differencesM

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:52`: Its doc comment says: "Length in the scene less the measured one, for each supplied distance." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:52`: unproven. No check was traced that refuses a broken or non-finite `differencesM`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:52`: a data member of `IScale`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:52`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ISeed.pose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:57`: Its doc comment says: "World-to-camera pose with its translation in site units."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:57`: unproven. No check was traced that refuses a broken or non-finite `pose`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:57`: a data member of `ISeed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:57`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ISeed.alternatives

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:62`: Its doc comment says: "Other poses that meet the tolerance everywhere, the closer ones first. Few or flat points can have them. A validation site decides."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:62`: unproven. No check was traced that refuses a broken or non-finite `alternatives`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:62`: a data member of `ISeed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:62`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ISeed.rotationSource

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:64`: Its doc comment says: "Whether the orientation was taken as it is, adjusted within its uncertainty or found from the anchors."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:64`: unproven. No check was traced that refuses a broken or non-finite `rotationSource`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:64`: a data member of `ISeed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:64`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ISeed.scale

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:66`: Its doc comment says: "Null means relative site units. This never certifies a physical scale."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:66`: unproven. No check was traced that refuses a broken or non-finite `scale`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:66`: a data member of `ISeed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:66`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ISeed.sensorUncertaintyPx

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:68`: Its doc comment says: "Supplied sensor uncertainty." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:68`: unproven. No check was traced that refuses a broken or non-finite `sensorUncertaintyPx`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:68`: a data member of `ISeed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:68`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ISeed.covariance

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:75`: Its doc comment says: "Covariance of three turns about the camera axes in radians, then of the translation in site units, from the pixel uncertainties and that of the orientation. The sites count as exact, and so does a sup…"

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:75`: unproven. No check was traced that refuses a broken or non-finite `covariance`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:75`: a data member of `ISeed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:75`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ISeed.designRatio

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:77`: Its doc comment says: "Singular ratio of what the start had to find: the shift, or the turns where no orientation is known."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:77`: unproven. No check was traced that refuses a broken or non-finite `designRatio`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:77`: a data member of `ISeed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:77`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ISeed.maximumErrorPx

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:79`: Its doc comment says: "Largest reprojection error at an anchor." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:79`: unproven. No check was traced that refuses a broken or non-finite `maximumErrorPx`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:79`: a data member of `ISeed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:79`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ISeed.anchors

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:85`: Its doc comment says: "Each anchor's reprojection error, and to first order the one it would have without taking part in the fit. The second is null where the others do not fix the camera. A mistaken anchor stands out there…"

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:85`: unproven. No check was traced that refuses a broken or non-finite `anchors`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:85`: a data member of `ISeed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:85`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ISeed.validationErrorPx

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:87`: Its doc comment says: "Largest error at a validation site, or null without one or with one behind the camera." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:87`: unproven. No check was traced that refuses a broken or non-finite `validationErrorPx`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:87`: a data member of `ISeed`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:87`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ICapture.mode

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:92`: Its doc comment says: "Stable local key for the device, lens setting, orientation and crop."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:92`: unproven. No check was traced that refuses a broken or non-finite `mode`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:92`: a data member of `ICapture`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:92`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ICapture.width

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:93`: The image size carries no unit or orientation. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:93`: unproven. No check was traced that refuses a broken or non-finite `width`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:93`: a data member of `ICapture`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:93`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ICapture.height

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:94`: The image size carries no unit or orientation. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:94`: unproven. No check was traced that refuses a broken or non-finite `height`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:94`: a data member of `ICapture`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:94`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IInput.boards

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:98`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:98`: unproven. No check was traced that refuses a broken or non-finite `boards`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:98`: a data member of `IInput`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:98`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IInput.policy

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:99`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:99`: unproven. No check was traced that refuses a broken or non-finite `policy`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:99`: a data member of `IInput`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:99`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IInput.budget

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:100`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:100`: unproven. No check was traced that refuses a broken or non-finite `budget`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:100`: a data member of `IInput`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:100`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IInput.tolerancePx

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:102`: Its doc comment says: "Numerical inversion error in pixels, separate from capture uncertainty." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:102`: unproven. No check was traced that refuses a broken or non-finite `tolerancePx`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:102`: a data member of `IInput`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:102`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IInput.maxIterations

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:104`: Its doc comment says: "Maximum forward evaluations per corrected pixel."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:104`: unproven. No check was traced that refuses a broken or non-finite `maxIterations`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:104`: a data member of `IInput`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:104`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IChart.width

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:108`: The chart size carries no unit or frame. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:108`: unproven. No check was traced that refuses a broken or non-finite `width`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:108`: a data member of `IChart`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:108`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IChart.height

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:109`: The chart size carries no unit or frame. It has no doc comment of its own. Repair: state it in the doc comment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:109`: unproven. No check was traced that refuses a broken or non-finite `height`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:109`: a data member of `IChart`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:109`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IChart.camera

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:111`: Its doc comment says: "Corrected chart. Board residuals do not quantify physical sensor uncertainty."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:111`: unproven. No check was traced that refuses a broken or non-finite `camera`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:111`: a data member of `IChart`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:111`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IPrepared.evidence

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:115`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:115`: unproven. No check was traced that refuses a broken or non-finite `evidence`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:115`: a data member of `IPrepared`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:115`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ILocation.view

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:148`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:148`: unproven. No check was traced that refuses a broken or non-finite `view`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:148`: a data member of `ILocation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:148`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ILocation.rotation

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:150`: Its doc comment says: "World-to-camera rotation in row-major order. Omit it where it is unknown."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:150`: unproven. No check was traced that refuses a broken or non-finite `rotation`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:150`: a data member of `ILocation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:150`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ILocation.rotationUncertaintyRadians

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:157`: Its doc comment says: "Standard deviation of the rotation about any axis, in radians. The anchors then adjust it. Omit it for a rotation that is certain." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:157`: unproven. No check was traced that refuses a broken or non-finite `rotationUncertaintyRadians`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:157`: a data member of `ILocation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:157`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ILocation.anchors

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:159`: Its doc comment says: "Two or more points with a rotation, three or more without."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:159`: unproven. No check was traced that refuses a broken or non-finite `anchors`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:159`: a data member of `ILocation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:159`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ILocation.validation

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:164`: Its doc comment says: "Points kept out of the fit that must also meet the tolerance. Anchors on one line cannot tell a turn about it, so one of these has to lie off it."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:164`: unproven. No check was traced that refuses a broken or non-finite `validation`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:164`: a data member of `ILocation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:164`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ILocation.distances

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:166`: Its doc comment says: "Measured lengths that set the scale. Omit them for relative site units."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:166`: unproven. No check was traced that refuses a broken or non-finite `distances`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:166`: a data member of `ILocation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:166`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ILocation.siteUnitM

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:168`: Its doc comment says: "Metres of one site unit where they are known, 1 for sites in metres. Distances are checked against it." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:168`: unproven. No check was traced that refuses a broken or non-finite `siteUnitM`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:168`: a data member of `ILocation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:168`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ILocation.minimumRatio

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:170`: Its doc comment says: "Minimum singular ratio for what the anchors determine and for the directions between the sites."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:170`: unproven. No check was traced that refuses a broken or non-finite `minimumRatio`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:170`: a data member of `ILocation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:170`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ILocation.tolerancePx

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:172`: Its doc comment says: "Maximum reprojection discrepancy at any anchor or validation site, in corrected pixels." The member name carries the unit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:172`: unproven. No check was traced that refuses a broken or non-finite `tolerancePx`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:172`: a data member of `ILocation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:172`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.ILocation.budget

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:174`: Its doc comment says: "The refinement ends by itself; its iterations are limited only where a limit is given."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:174`: unproven. No check was traced that refuses a broken or non-finite `budget`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:174`: a data member of `ILocation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:174`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IObservation.capture

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:195`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:195`: unproven. No check was traced that refuses a broken or non-finite `capture`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:195`: a data member of `IObservation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:195`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IObservation.visible

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:197`: Its doc comment says: "Confirmed sites in the original oriented image. Keep calibration anchors out."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:197`: unproven. No check was traced that refuses a broken or non-finite `visible`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:197`: a data member of `IObservation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:197`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IObservation.mask

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:199`: Its doc comment says: "Optional confirmed categorical labels on the original grid."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:199`: unproven. No check was traced that refuses a broken or non-finite `mask`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:199`: a data member of `IObservation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:199`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false

# src/photo/AutoMovieRecoveryPhotoCalibration.ts#AutoMovieRecoveryPhotoCalibration.IObservation.pose

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scale

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:200`: it holds a declared value or record and states no quantity, constant or scale of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#findings-and-refusal

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:200`: unproven. No check was traced that refuses a broken or non-finite `pose`, or that shows why it is absent, on every path that reads or writes it. Repair: validate it where it enters and assert the finding through a public entry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#no-hidden-state-or-subject

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:200`: a data member of `IObservation`. It holds no state between calls and adds no subject beyond what its type name states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/photo/AutoMovieRecoveryPhotoCalibration.ts:200`: no public-entry test covers this type. Repair: assert it through the public function that reads or returns it, on unrelated inputs.

- satisfied: false
