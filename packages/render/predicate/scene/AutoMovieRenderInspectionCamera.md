# src/scene/AutoMovieRenderInspectionCamera.ts#AutoMovieRenderInspectionCamera.precheck

## @evidence contracts/development/common.md#meaningful-documentation

The check samples placed film-camera states, returns camera findings by shot and describes measured visibility and framing in the retained report. The shot labels are carried in both structured findings and plain warning text.

## @evidence contracts/development/implementation.md#principled-implementation

Each planned instant lies inside its shot interval. The checker reads the resolved target and camera from that placement and compares the blocked ray share, projected edge margins and scale against authored limits. It records uncertain coverage, retaining the complete observations on failure. It groups contiguous severe occlusions by subject and blocker and keeps their strongest witness.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each sampled placement prepares the camera ray scene once for all its target requirements. It keeps the resulting reports, and no renderer or GPU frame is allocated. The caller can set the sample rate and triangle budget.

# src/scene/AutoMovieRenderInspectionCamera.ts#AutoMovieRenderInspectionCamera.precheckFilm

## @evidence contracts/development/common.md#meaningful-documentation

The film entry adapts a mounted production's camera placement and timed targets. It reports CPU camera observations and disposes the temporary production mount.

## @evidence contracts/development/implementation.md#principled-implementation

The film adapter uses the playback entry and the same placement path as the draw host. The active cut samples the film second and transition handles use their shot-local time. The camera retains the film's aspect before the shared precheck reads each target.

## @evidence contracts/development/implementation.md#efficient-algorithms

The adapter acquires one production mount and prepares its target resolution on the first placement. Every sample then uses that mount, and a `finally` releases it whether sampling succeeds or throws.

# src/scene/AutoMovieRenderInspectionCamera.ts#AutoMovieRenderInspectionCamera.decodeRecorded

## @evidence contracts/development/common.md#meaningful-documentation

The input is the stored camera JSON from a drawn capture cell. Success carries the camera in `data`. Failure carries the `camera-record` member of `IAutoMovieInspectionError`. Its path identifies the root for unreadable JSON or a non-object value and each invalid record field when the object can be read.

## @evidence contracts/development/implementation.md#principled-implementation

The decoder applies the same grammar used by capture comparison. It checks the pose vectors, clip distances and lens fields of the selected projection. When projection identity is present, it checks the two matrices, raster and layer mask. Absent identity still admits descriptive settings. An invalid record supplies no substitute camera.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each call parses its camera text once and reads each field once. Independent field errors share one array in a stable order. Comparison keys use the decoded camera only when the decoder returned it successfully.
