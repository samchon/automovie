# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.of

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.of

Motion primitive reading the performer's joint ranges as `IAutoMovieMotionHumanLimits`. It only calls `packages/motions/src/internal/reach-range/readHumanLimits.ts#readHumanLimits` with the action context.

That service walks the bones of the registered skeleton once, keeps the first constraint of each joint through `humanRangeConstraintOf` and `humanRangeConstraintAxes`, and builds a fresh record. It restates the body's stored constraints; nothing is solved.
