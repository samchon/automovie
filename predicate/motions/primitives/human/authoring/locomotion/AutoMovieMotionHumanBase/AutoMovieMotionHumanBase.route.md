# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.route

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.route

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.route #6173fc3 Read the whole method. -->

Motion primitive declaring a clock length that follows a travel operation, optionally between two of its events. It only builds that reference; how long the route takes is computed by `packages/motions/src/internal/motion-compiler/timing/timeHumanRoute.ts#timeHumanRoute`; the function returns an `IAutoMovieMotionHumanOperationLength`.
