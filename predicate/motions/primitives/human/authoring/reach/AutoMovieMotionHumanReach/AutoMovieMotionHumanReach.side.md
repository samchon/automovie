# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.side

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.side

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.side #a757393 Read the function and readHumanSide. -->

Motion primitive. It returns a `sided` part holding a strain rule and the two operations for the left and the right hand. It picks nothing. The compiler reads the rule once, at entry, in `packages/motions/src/internal/motion-compiler/composition/readHumanSide.ts#readHumanSide`, and serves the chosen operation.
