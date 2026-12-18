# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.bounce

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.bounce

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.bounce #9f5411c Read the whole method. -->

Motion primitive. It declares a seated heel bounce about the planted ball as an `IAutoMovieMotionHumanPartFootBounce` tagged `footBounce`, holding the caller's window and either the rate with lift or the count with angle. No function is called and no value is derived; the motion compiler generates the bouncing from those numbers, in `packages/motions/src/internal/foot/footBounce.ts#footBounce`.
