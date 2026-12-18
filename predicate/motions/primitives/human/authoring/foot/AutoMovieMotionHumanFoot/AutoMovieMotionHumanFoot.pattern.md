# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pattern

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pattern

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pattern #064bab7 Read the method and internal/foot/declareFootPattern.ts. -->

Motion primitive. It returns the `steps` and `lift` of an `IFootwork`. It calls `packages/motions/src/internal/foot/declareFootPattern.ts#declareFootPattern`, which only builds declarations: each caller window becomes a footfall whose foot follows the pattern's lead flag, with a proportional target beside the entered sole. Its coefficient, twice the pattern's lateral or forward number with the sign of the lead foot, is arithmetic on the two inputs alone, and the lengths stay in shoulder half-widths and stature shares. The motion compiler resolves those shares for the performer and solves the steps in `packages/motions/src/internal/base/baseFootwork.ts#baseFootwork`.
