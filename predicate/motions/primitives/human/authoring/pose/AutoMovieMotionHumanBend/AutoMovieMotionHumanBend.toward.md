# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.toward

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.toward

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.toward #93925f0 Read the whole function, which calls nothing, and reachArm.ts and reachLeg.ts. -->

Motion primitive. It returns the declaration `IAutoMovieMotionHumanReachPole` (`{ type: "pole", target }`) keeping the caller's `IAutoMovieMotionFrameTarget` unread, and calls nothing.

The frame is read at each instant and the middle joint turned toward it by the compiler reaches `packages/motions/src/internal/reach/reachArm.ts#reachArm` and `packages/motions/src/internal/reach/reachLeg.ts#reachLeg`.
