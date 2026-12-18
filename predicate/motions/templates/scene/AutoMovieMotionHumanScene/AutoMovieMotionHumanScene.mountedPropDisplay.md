# packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.mountedPropDisplay

## @evidence ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.mountedPropDisplay

<!-- @evidenceReview ../../../../../packages/motions/src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.mountedPropDisplay #de91f87 Opened the method and sceneMountedPropDisplay.ts. -->

Scene recipe for showing a prop while riding. Paths are under `packages/motions/src/`. The method forwards to `internal/scene/sceneMountedPropDisplay.ts#sceneMountedPropDisplay`, which refuses a display hand that also holds a ride site, then appends an optional `AutoMovieMotionHumanSeatedTransitions.sitCarried`, a `AutoMovieMotionHumanVehicleRiding.rideSeated` and an overlaid `AutoMovieMotionHumanStageFight.propCue`, synced to the caller's cue when one is given. It only composes templates on the chain; the chain's acts are computed by the motion compiler.
