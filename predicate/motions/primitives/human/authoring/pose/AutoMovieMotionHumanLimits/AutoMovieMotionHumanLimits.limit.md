# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.limit

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.limit

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.limit #7098b5b Opened the method and prepareHumanRangeLimit.ts. -->

Motion primitive reading one end of a joint's clinical range, `number | null`, in degrees. It calls `packages/motions/src/internal/reach-range/prepareHumanRangeLimit.ts#prepareHumanRangeLimit` with the caller's bone and then applies the returned reader to the caller's motion.

The service reads the constant joint table `AutoMovieCoreDefaultHumanoidRom` of the core package, picks the axis of the motion and its signed end, and answers null for an absent joint, a locked axis or a zero end. It depends on the two arguments alone, so it is a table lookup and no motion calculation.
