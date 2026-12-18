# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.hold

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.hold

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.hold #b6dd2a3 Read the method, apparatusHold, APPARATUS_SUPPORT, SUSPENDED and prepareBuiltinMotion. -->

Motion template returning a prepared action result. It passes the chosen apparatus to `packages/motions/src/internal/apparatus/apparatusHold.ts#apparatusHold`, which declares a `support` operand with two bilateral contacts through `AutoMovieMotionHumanBase.support` and picks the limb, contact kind, ending base and cuts from the stored `APPARATUS_SUPPORT` table. The approach and hold phases take the authored seconds. `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` builds the composition once with `packages/motions/src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.human`; the compiler's support service computes the body.
