# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSwing

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSwing

Motion primitive. It declares one swing there and back on two fixed phases. It calls `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.swing` with instants `start` and `end`, and `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwing` for each half period's length. Every second is produced by the motion compiler from that operation, in `timeHumanSwing`; the pose is solved by `prepareBaseHangingSwing`. It returns an `IAutoMovieMotionHumanTimedOperation` of `IAutoMovieMotionHumanPartSwing`.
