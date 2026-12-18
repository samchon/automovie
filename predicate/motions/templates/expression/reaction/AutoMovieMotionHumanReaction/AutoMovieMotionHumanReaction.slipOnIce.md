# packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slipOnIce

## @evidence ../../../../../../packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slipOnIce

Template composition of slipping on ice, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>` from `packages/motions/src/internal/human-reaction/environment/slipOnIce.ts#slipOnIce`. It states the two authored intervals, a `trunkLean` backward (heading 180 degrees) by the authored lean through the spine and a `footSlide` of the authored heel by the authored travel. All numbers are parameters or literals.

`packages/motions/src/internal/human-reaction/environment/slip-on-ice/SLIP_ON_ICE.ts#SLIP_ON_ICE` is the composition it applies, built by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The compiler computes the lean in `packages/motions/src/internal/trunk-authoring/prepareAuthoredHumanTrunkLean.ts#prepareAuthoredHumanTrunkLean` and the sliding heel, leg reach and ground contact in `packages/motions/src/internal/foot/footSlide.ts#footSlide`.
