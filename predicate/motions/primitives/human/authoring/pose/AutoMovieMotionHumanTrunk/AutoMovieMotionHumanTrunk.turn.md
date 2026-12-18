# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.turn

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.turn

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.turn #b56b57c Read the whole function, which calls nothing, and prepareAuthoredHumanTrunkTurn.ts. -->

Motion primitive. With an action context it returns the result of `prepareAuthoredHumanTrunkTurn`; without one it returns the declaration `IAutoMovieMotionHumanPartTrunkTurn` (`{ type: "trunkTurn", props }`): a yaw or a turn target and whether the head keeps facing as before. The props are copied and nothing is called.

The yaw toward a target, the lumbar and thoracic split and the head's counter-turn are computed by the compiler's `packages/motions/src/internal/trunk-authoring/prepareAuthoredHumanTrunkTurn.ts#prepareAuthoredHumanTrunkTurn`.
