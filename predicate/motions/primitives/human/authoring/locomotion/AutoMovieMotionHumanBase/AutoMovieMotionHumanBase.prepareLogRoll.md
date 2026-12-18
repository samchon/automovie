# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareLogRoll

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareLogRoll

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareLogRoll #04fd6b4 Read the method and tumble. -->

Motion primitive. It declares a sideways roll about the body's length on its own clock. For a count of half turns the signed turns are that count over two, negative toward the right; this is arithmetic on the request alone. A floor point is passed through as the goal. It calls `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.tumble` and names the operation as the length of one `rolling` phase under the manner. The motion compiler finds the path and time. It returns an `IAutoMovieMotionHumanTimedOperation` of `IAutoMovieMotionHumanPartTumble`, which neither `prepareHumanOperand` nor `timeHumanOperation` serves yet.
