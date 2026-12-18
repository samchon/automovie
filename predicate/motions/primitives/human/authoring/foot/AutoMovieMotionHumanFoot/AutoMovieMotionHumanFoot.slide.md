# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.slide

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.slide

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.slide #eebda6a Read the whole method. -->

Motion primitive. It declares a foot that slides along its support and stops, by returning an `IAutoMovieMotionHumanPartFootSlide` tagged `footSlide` around the caller's window, travel and bearing part. It calls nothing and evaluates nothing. The motion compiler works out the sole's path and contact in `packages/motions/src/internal/foot/footSlide.ts#footSlide`.
