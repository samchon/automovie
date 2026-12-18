# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.head

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.head

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.head #876685a Read the whole function, which calls nothing, and prepareAuthoredHumanHeadPlacement.ts. -->

Motion primitive for a head contact such as a kiss. It returns the declaration `IAutoMovieMotionHumanPartTrunkHead` (`{ type: "trunkHead", props }`): the head point, its goal, the instants and which joints may help. Nothing is called.

The neck, spine and pelvis pose that brings the point to the goal, with head-collider clearance, is computed by the compiler's `packages/motions/src/internal/head-placement/prepareAuthoredHumanHeadPlacement.ts#prepareAuthoredHumanHeadPlacement`.
