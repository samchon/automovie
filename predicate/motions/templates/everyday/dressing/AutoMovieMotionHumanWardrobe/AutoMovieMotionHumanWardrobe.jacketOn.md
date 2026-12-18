# packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.jacketOn

## @evidence ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.jacketOn

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.jacketOn #03ee3b0 Opened wardrobeJacketOn.ts, declareHeldTravel.ts, declareJacketSeat.ts, declareWardrobeCollar.ts, COAT_PARTNER_COLLAR.ts, WARDROBE_JACKET_ON.ts, the two cut tables, defineHumanCuts.ts, defineHumanCutRow.ts, HUMAN_CUT_WINDOWS.ts, prepareHumanOperand.ts and measurePhaseLength.ts. -->

Motion template seating a held jacket; it returns `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. Paths are under `packages/motions/src/internal/`.

Calls: `wardrobe/wardrobeJacketOn.ts#wardrobeJacketOn` (builds the clock and operand); `wardrobe/declareHeldTravel.ts#declareHeldTravel`, `wardrobe/declareJacketSeat.ts#declareJacketSeat` and `wardrobe/declareWardrobeCollar.ts#declareWardrobeCollar` (declaration builders, the last reading `wardrobe/COAT_PARTNER_COLLAR.ts#COAT_PARTNER_COLLAR`, data); `wardrobe/WARDROBE_JACKET_ON.ts#WARDROBE_JACKET_ON` (data composition with `wardrobe/WARDROBE_ENTRY_CUTS.ts#WARDROBE_ENTRY_CUTS` and `wardrobe/WARDROBE_RECOVERY_CUTS.ts#WARDROBE_RECOVERY_CUTS`, built by `action-cuts/defineHumanCuts.ts#defineHumanCuts` and `action-cuts/defineHumanCutRow.ts#defineHumanCutRow` over `action-cuts/HUMAN_CUT_WINDOWS.ts#HUMAN_CUT_WINDOWS`), lowered through `motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` and `AutoMovieMotionCompiler.human` (motion compiler).

The motion compiler computes the carry time in `phase-clock/measurePhaseLength.ts#measurePhaseLength` and the placement in `custody/custodyPlace.ts#custodyPlace`.
