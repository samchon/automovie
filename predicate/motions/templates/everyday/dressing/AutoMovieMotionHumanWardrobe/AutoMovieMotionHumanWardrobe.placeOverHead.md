# packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.placeOverHead

## @evidence ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.placeOverHead

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.placeOverHead #bbca6e5 Opened wardrobePlaceOverHead.ts, declareWardrobeOverheadClock.ts, WARDROBE_OVERHEAD.ts and prepareHumanOperand.ts. -->

Motion template lowering a neck loop onto a recipient; return type `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. It calls `packages/motions/src/internal/wardrobe/wardrobePlaceOverHead.ts#wardrobePlaceOverHead`, which builds only declarations: the clock from `packages/motions/src/internal/wardrobe/declareWardrobeOverheadClock.ts#declareWardrobeOverheadClock` and a `neckLoop` form of the `reachOverHead` operand (loop, partner, optional side), on `packages/motions/src/internal/wardrobe/WARDROBE_OVERHEAD.ts#WARDROBE_OVERHEAD` (data composition of the motion compiler). Course, hand gaps and the custody transfer are computed by the motion compiler in `packages/motions/src/internal/apparel/overhead/prepareHumanReachOverHead.ts#prepareHumanReachOverHead`.
