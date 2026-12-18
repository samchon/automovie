# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.prepareAim

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.prepareAim

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.prepareAim #d6767ea Read the whole class and createMotionPlayback.ts. -->

Binding of a target's world point and normal for an aiming person. `internal/human-performance-aim/prepareHumanAimTarget.ts#prepareHumanAimTarget` takes the state, the target and the caller's body and bones, and returns a reader over seconds and posture. Path under `packages/motions/src/`.

The aim is computed in that service at each read.
