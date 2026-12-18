# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.flinch

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.flinch

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.flinch #6084c33 Opened contact-response/flinch.ts, FLINCH.ts, declareFlinchCover.ts and its range constants. -->

Template composition of a flinch, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>` from `packages/motions/src/internal/human-reaction/contact-response/flinch.ts#flinch`. It takes the authored intensity, else the manner's, else 1, and states a `trunkLean` away from the target through `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.of`, an `add` of neck flexion and two `freeHand` reaches from `packages/motions/src/internal/human-reaction/contact-response/flinch/declareFlinchCover.ts#declareFlinchCover`. Intensity is passed as a share of ranges; the compiler reads the ranges.

`packages/motions/src/internal/human-reaction/contact-response/flinch/FLINCH.ts#FLINCH` is the composition, built by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` with cuts from `packages/motions/src/internal/action-cuts/defineHumanCuts.ts#defineHumanCuts`. Range durations are read by `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength`; lean, angles and fists are solved by the compiler's `trunkLean`, `add` and `reachArm` operations.
