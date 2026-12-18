# packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.bindPartner

## @evidence ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.bindPartner

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.bindPartner #f2e02bc Opened bindPartner.ts, bindDressPartner.ts, DRESS_PARTNER.ts, declareHumanTargetFrame.ts, declareHeldTravel.ts, AutoMovieMotionHumanPhases.ts, readHumanPhasePause.ts, HUMAN_TIMING_PAUSES.ts and prepareHumanOperand.ts. -->

Motion template tying a restraint on a partner, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. All paths are under `packages/motions/src/`.

- `internal/apparel/bindPartner.ts#bindPartner` chooses the bond target by a parameter and builds it, using `internal/reference-frames/declareHumanTargetFrame.ts#declareHumanTargetFrame` (declaration builder) when no region is named.
- `internal/apparel/bindDressPartner.ts#bindDressPartner` builds the clock and `custodyPlace` operand with `internal/wardrobe/declareHeldTravel.ts#declareHeldTravel` and `primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.pause`, which returns `internal/phase-clock/readHumanPhasePause.ts#readHumanPhasePause` from the table `internal/authored-motion-timing/HUMAN_TIMING_PAUSES.ts#HUMAN_TIMING_PAUSES` (data).
- `internal/apparel/DRESS_PARTNER.ts#DRESS_PARTNER` is a data composition lowered by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` and `AutoMovieMotionCompiler.human` (motion compiler).

The motion compiler computes placement and the tie in `internal/custody/custodyPlace.ts#custodyPlace`, and the approach time in `internal/phase-clock/measurePhaseLength.ts#measurePhaseLength`.
