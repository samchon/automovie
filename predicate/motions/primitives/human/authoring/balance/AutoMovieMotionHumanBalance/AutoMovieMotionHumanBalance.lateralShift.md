# packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.lateralShift

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.lateralShift

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.lateralShift #e32803f Read the function and prepareAuthoredHumanTrunkLean. -->

Motion primitive. It returns a `trunkLean` part that moves the hips sideways over planted feet with the trunk upright: it renames the signed `by` to `shift` and fixes the heading to the performer's left (azimuth 90). It calls nothing and computes nothing. The travel is solved by `packages/motions/src/internal/trunk-authoring/prepareAuthoredHumanTrunkLean.ts#prepareAuthoredHumanTrunkLean`, which treats a direction with a shift and no angle as upright travel.
