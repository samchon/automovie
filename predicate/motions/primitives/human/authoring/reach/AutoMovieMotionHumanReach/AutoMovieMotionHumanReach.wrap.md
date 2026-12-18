# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.wrap

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.wrap

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.wrap #957b5e2 Read the function, declareHumanReachWrap and reachArm. -->

Motion primitive. It declares one arm round a partner from behind through `packages/motions/src/internal/reach/declareHumanReachWrap.ts#declareHumanReachWrap`, a `reachArm` part whose only goal lays the palm on the partner's chest on the same side, with the partner kept clear except there. It chooses the chest region by side and computes nothing; `packages/motions/src/internal/reach/reachArm.ts#reachArm` finds the way round.
