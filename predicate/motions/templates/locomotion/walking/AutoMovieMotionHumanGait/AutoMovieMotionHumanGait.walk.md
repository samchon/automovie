# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.walk

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.walk

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.walk #c820656 Read the method, performTravel, walkCuts and prepareWalk. -->

Motion template. It composes a walk to a floor point and returns an `IAutoMovieResult` of `IAutoMovieMotionHumanPrepared`. It calls `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.prepareWalk` for the route and its clock, and `packages/motions/src/internal/gait-actions/performTravel.ts#performTravel`, which declares a `human` composition with that travel as its base and publishes `arrive`, using the cut table `walkCuts`. The compiler, `AutoMovieMotionCompiler.human` with the `baseTravel` service, computes the gait.
