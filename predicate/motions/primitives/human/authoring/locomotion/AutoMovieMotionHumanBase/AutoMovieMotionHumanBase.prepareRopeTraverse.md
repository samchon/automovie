# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareRopeTraverse

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareRopeTraverse

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareRopeTraverse #d647cdf Read the method and climb. -->

Motion primitive. It declares crossing a level rope or bar as a climb over a line route naming the rope entity and its line site, with the signed travel and style. It calls `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.climb` to build that operation and wraps it in a single `traversing` phase whose length names it, under the manner. The motion compiler plans the hand-over-hand moves and their seconds, in `packages/motions/src/internal/action-preparation/prepareBaseClimb.ts#prepareBaseClimb` and `packages/motions/src/internal/motion-compiler/timing/timeHumanClimb.ts#timeHumanClimb`. It returns an `IAutoMovieMotionHumanTimedOperation` of `IAutoMovieMotionHumanPartClimb`.
