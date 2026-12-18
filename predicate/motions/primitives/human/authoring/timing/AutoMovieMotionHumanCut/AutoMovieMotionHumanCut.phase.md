# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.phase

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.phase

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.phase #146e197 Opened the method and defineHumanPhaseCut.ts. -->

Motion primitive for a cut between two cycles at a shared event. It returns an `IAutoMovieMotionHumanCut.IRow` of kind `phase`, built by `packages/motions/src/internal/action-cuts/defineHumanPhaseCut.ts#defineHumanPhaseCut`: the target and marker are the author's, the window defaults to `anytime`, the blend to `smooth` and the kept support to the stance foot. No time is found here. The compiler finds the marker's occurrence and enters the target at its earliest match.
