# packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHat

## @evidence ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHat

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanWardrobe.ts#AutoMovieMotionHumanWardrobe.dressHat #0067885 Opened wardrobeHeadwear.ts, declareHeadwearPlace.ts, declareHeadwearSteady.ts, declareHeldTravel.ts, HEADWEAR_SITES.ts, WARDROBE_HEADWEAR.ts, AutoMovieMotionHumanPhases.ts, readHumanPhasePause.ts, HUMAN_TIMING_PAUSES.ts, defineHumanCuts.ts, defineHumanCutRow.ts, HUMAN_CUT_WINDOWS.ts, readHumanCutBlendSeconds.ts, the whole of HUMAN_DEFAULT_ENTRIES.ts, prepareHumanOperand.ts and measurePhaseLength.ts. -->

Motion template putting a held hat on; returns `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. Paths are under `packages/motions/src/internal/`.

- `wardrobe/wardrobeHeadwear.ts#wardrobeHeadwear` with `"hat"` builds the declarations.
- Builders: `wardrobe/declareHeadwearPlace.ts#declareHeadwearPlace` (a `custodyPlace` retreating by the `place.setback` default key), `wardrobe/declareHeadwearSteady.ts#declareHeadwearSteady` (a `reachArm` palm on the temple) and `wardrobe/declareHeldTravel.ts#declareHeldTravel`; data `wardrobe/HEADWEAR_SITES.ts#HEADWEAR_SITES`.
- Pauses: `AutoMovieMotionHumanPhases.pause` over `phase-clock/readHumanPhasePause.ts#readHumanPhasePause` and `authored-motion-timing/HUMAN_TIMING_PAUSES.ts#HUMAN_TIMING_PAUSES`.
- `wardrobe/WARDROBE_HEADWEAR.ts#WARDROBE_HEADWEAR` (data composition) takes its cuts from `action-cuts/defineHumanCuts.ts#defineHumanCuts`, `action-cuts/defineHumanCutRow.ts#defineHumanCutRow`, `action-cuts/HUMAN_CUT_WINDOWS.ts#HUMAN_CUT_WINDOWS` and `action-cuts/readHumanCutBlendSeconds.ts#readHumanCutBlendSeconds`, which reads `defaults/HUMAN_DEFAULT_ENTRIES.ts#HUMAN_DEFAULT_ENTRIES` (data).

The motion compiler computes the arms (`custody/custodyPlace.ts#custodyPlace`, `reach/reachArm.ts#reachArm`) and the travel times (`phase-clock/measurePhaseLength.ts#measurePhaseLength`).
