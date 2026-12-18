# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.bow

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.bow

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.bow #cb265e0 Read the whole function, which calls nothing, and prepareAuthoredHumanTrunkLean.ts. -->

Motion primitive. It returns the declaration `IAutoMovieMotionHumanPartTrunkLean` for a bow: a `trunkLean` straight ahead (heading azimuth 0) shared by the hips alone. The only arithmetic is the sign change of the author's `back` travel into `shift`, a restatement of the same input. Nothing is called.

The hip angles that pitch the trunk and hold the plants are computed by the compiler's `packages/motions/src/internal/trunk-authoring/prepareAuthoredHumanTrunkLean.ts#prepareAuthoredHumanTrunkLean`.
