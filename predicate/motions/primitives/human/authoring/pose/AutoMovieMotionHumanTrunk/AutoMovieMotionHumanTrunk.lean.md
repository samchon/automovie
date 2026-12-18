# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.lean

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.lean

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.lean #59482b2 Read the whole function, which calls nothing, and prepareAuthoredHumanTrunkLean.ts. -->

Motion primitive. With an action context it returns the result of the same `prepareAuthoredHumanTrunkLean` service; without one it returns the declaration `IAutoMovieMotionHumanPartTrunkLean` (`{ type: "trunkLean", props }`) holding the caller's direction, angle or shift, pelvis share and the goals to keep in reach, all as given. It calls nothing and computes nothing.

The motion compiler's `trunkLean` operation computes the lean: `packages/motions/src/internal/trunk-authoring/prepareAuthoredHumanTrunkLean.ts#prepareAuthoredHumanTrunkLean`, dispatched by `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`. It converts a force-given angle from the body's mass, reads the lumbar, thoracic and cervical shares, writes the stated lean tracks and held plants, and fits the lean that keeps the goals in reach.
