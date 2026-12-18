# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.within

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.within

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.within #2b0b89f Opened the method and prepareHumanTrunkWithinReach.ts. -->

Motion primitive for leaning only as far as a set of goals needs. It reads no value itself: it forwards the action context and the lean requests to `packages/motions/src/internal/trunk-clearance/prepareHumanTrunkWithinReach.ts#prepareHumanTrunkWithinReach`, a trunk service of the motion compiler, and returns that service's `IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>`.

The service computes everything: the least forward hinge about the hips that brings each hand, head or held goal within reach at its key seconds, the neck and head tuck for a near head goal, the ramp keys of the root's arc, and the refusals `parameter` and `reach`. The method computes nothing.
