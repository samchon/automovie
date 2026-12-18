# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.follow

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.follow

Motion primitive declaring a limp chain that trails its driver. It returns `IAutoMovieMotionHumanPartFollow`, type `follow` with chain, driver, window and response, and calls nothing. The swing is solved by the compiler in `packages/motions/src/internal/motion-compiler/physics/prepareFollow.ts#prepareFollow`: it reads the driver's motion, integrates the damped springs, clamps joints to their ranges and keys them adaptively.
