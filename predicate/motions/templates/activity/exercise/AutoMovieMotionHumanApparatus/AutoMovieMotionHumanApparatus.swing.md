# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.swing

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.swing

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.swing #8c2b273 Read the method, apparatusSwing and its fixed composition. -->

Motion template for swinging under entered grips. `packages/motions/src/internal/apparatus/apparatusSwing.ts#apparatusSwing` maps each authored grip to a hand hold and hands them with the amplitude to `AutoMovieMotionHumanBase.swing`. One fixed phase lasts the authored `seconds`, and an inertialized cut at the end keeps the grips. It returns the prepared result of `AutoMovieMotionCompiler.human`, reached through `prepareBuiltinMotion`; the pendulum path is computed by the compiler's swing service.
