# packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.prepareJacketSeat

## @evidence ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.prepareJacketSeat

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.prepareJacketSeat #1a76f07 Opened declareJacketSeat.ts, declareWardrobeCollar.ts, COAT_PARTNER_COLLAR.ts and prepareHumanOperand.ts. -->

Motion template that only declares despite its name. It returns `IAutoMovieMotionHumanPartCustodyPlace<Instant>`. It calls `packages/motions/src/internal/wardrobe/declareJacketSeat.ts#declareJacketSeat` (builds the declaration laying the `wear` socket on the chest), which calls `packages/motions/src/internal/wardrobe/declareWardrobeCollar.ts#declareWardrobeCollar` (builds `between`/`offset` frame records from the constant `packages/motions/src/internal/wardrobe/COAT_PARTNER_COLLAR.ts#COAT_PARTNER_COLLAR`, data). When composed, the motion compiler computes the placement and grip release in `packages/motions/src/internal/custody/custodyPlace.ts#custodyPlace`, dispatched by `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
