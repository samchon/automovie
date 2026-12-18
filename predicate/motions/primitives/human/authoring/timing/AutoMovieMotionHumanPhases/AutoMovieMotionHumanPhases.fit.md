# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.fit

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.fit

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.fit #6d6cc91 Opened the method and fitHumanPhaseDuration.ts. -->

Motion primitive arithmetic over authored seconds: returns `IAutoMovieMotionHumanPhases.IFittedDuration`, the opening clipped to the total and the remaining tail held at no less than the minimum. It calls only `packages/motions/src/internal/phase-clock/fitHumanPhaseDuration.ts#fitHumanPhaseDuration`, a `min` and a `max` on its three numbers. No body, scene or neighbouring action enters, so nothing would have to be computed again and no compiler operation is involved.
