# packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.keep

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.keep

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.keep #2e4f624 Read the function and prepareBalanceKeep. -->

Motion primitive. It wraps the author's part, weight, ramps and window as a `balanceKeep` part (`IAutoMovieMotionHumanPartBalanceKeep`) without arithmetic. Finding the centre of mass, the shift that brings it over the bearing soles and the refusal when it lies too far off are the compiler's, in `packages/motions/src/internal/motion-compiler/physics/prepareBalanceKeep.ts#prepareBalanceKeep`.
