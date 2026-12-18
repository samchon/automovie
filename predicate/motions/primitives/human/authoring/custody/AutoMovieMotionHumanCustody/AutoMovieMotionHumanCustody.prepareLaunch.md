# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareLaunch

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareLaunch

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.prepareLaunch #d5566fe Read the function, the operand dispatch and custodyLaunch in full; the function only wraps its props. -->

This Motion primitive declares releasing a held prop into flight toward a target, a velocity, a rebound or with the hand's own velocity. It returns an `IAutoMovieMotionHumanPartCustodyLaunch`, the operand `custodyLaunch` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` calls `packages/motions/src/internal/custody/custodyLaunch.ts#custodyLaunch`. The compiler reads which hands hold the prop, the pose of the prop on the displayed body at the release, the aim with its scatter and the sphere of a ball, then plans the flight, the end of the grip contacts and, for a rebound, the hold at the return.
