# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.narrow

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.narrow

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.narrow #c42c33c Read the whole function, which calls nothing, and hatchJointLimits.ts and prepareJointLimits.ts. -->

Motion primitive. With an action context it restates the request as an operand with `hatchJointLimits` and returns the result of the compiler's `prepareJointLimits` for the given clock. Without one it returns the declaration `IAutoMovieMotionHumanPartJointLimits` (`{ type: "jointLimits", props }`) with the caller's ranges and instants unchanged, and calls nothing.

The compiler turns it into a term in `packages/motions/src/internal/motion-compiler/coupled/hatchJointLimits.ts#hatchJointLimits` and checks it against the body's own ranges in `packages/motions/src/internal/motion-compiler/coupled/prepareJointLimits.ts#prepareJointLimits`, refusing an empty or widening range.
